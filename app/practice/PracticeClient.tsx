'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { answerOptions, answerPractice, beginPractice, emptyPractice, learnPracticeWord, practiceDate, type PracticeCard, type PracticeState } from '@/lib/practice';
import { readPractice, savePractice } from '@/lib/practiceStorage';
import { geLetterToHint } from '@/lib/transliteration';
import { playLetterAudio, stopLetterAudioPlayback } from '@/lib/playLetterAudio';
import { geLetterAudioMap } from '@/lib/georgianAlphabet';
import { trackEvent } from '@/lib/analytics';

type Feedback = { card: PracticeCard; selected: string; options: string[]; correct: boolean; last: boolean };

export default function PracticeClient({ cards }: { cards: PracticeCard[] }) {
  const [state, setState] = useState<PracticeState>(emptyPractice);
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState(practiceDate);
  const [revealed, setRevealed] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const locked = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const day = practiceDate();
    const previous = readPractice();
    const next = beginPractice(cards, previous, day);
    setToday(day);
    setState(next);
    setSaveFailed(!savePractice(next));
    setReady(true);
    if (next.active) {
      const eventKey = `deda:practice-start:${next.active.id}`;
      let alreadyTracked = false;
      try {
        alreadyTracked = sessionStorage.getItem(eventKey) === '1';
        sessionStorage.setItem(eventKey, '1');
      } catch {}
      if (!alreadyTracked) trackEvent(previous.active ? 'resume_reading_practice' : 'start_reading_practice', { words_total: next.active.cardIds.length, previous_days: Object.keys(previous.days).length });
    }
  }, [cards]);

  useEffect(() => {
    const refresh = () => {
      setToday(practiceDate());
      if (saveFailed) return;
      setState(beginPractice(cards, readPractice(), practiceDate()));
      setFeedback(null);
      setRevealed(false);
      locked.current = false;
    };
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
      stopLetterAudioPlayback();
    };
  }, [cards, saveFailed]);

  function commit(next: PracticeState) {
    setState(next);
    setSaveFailed(!savePractice(next));
  }

  function continueLearning() {
    if (!revealed || locked.current) return;
    locked.current = true;
    commit(learnPracticeWord(state));
    setRevealed(false);
    setAudioError(false);
    heading.current?.focus();
    requestAnimationFrame(() => { locked.current = false; });
  }

  function choose(selected: string) {
    if (!card || feedback || locked.current || learning) return;
    locked.current = true;
    const correct = selected === card.reading;
    const next = answerPractice(state, correct, practiceDate());
    const last = next.active === null;
    setFeedback({ card, selected, options, correct, last });
    setToday(practiceDate());
    commit(next);
    trackEvent('answer_reading_practice', { correct, question_number: (session?.answers.length ?? 0) + 1 });
    if (last) trackEvent('complete_reading_practice', { words_total: next.days[practiceDate()]?.total, first_try_correct: next.days[practiceDate()]?.correct, practice_days: Object.keys(next.days).length });
  }

  function nextQuestion() {
    setFeedback(null);
    locked.current = false;
    heading.current?.focus();
  }

  const session = state.active;
  const learning = !!session && session.learned < session.cardIds.length;
  const index = session ? learning ? session.learned : session.answers.length : 0;
  const card = feedback?.card ?? cards.find(item => item.id === session?.cardIds[index]);
  const count = session?.cardIds.length ?? state.days[today]?.total ?? 5;
  // Distractors come from the beginning of the same course, rather than unseen advanced lessons.
  const optionPool = cards.slice(0, Math.max(5, cards.findIndex(item => item.id === card?.id) + 1));
  const options = feedback?.options ?? (card ? answerOptions(card, optionPool, session?.id ?? today) : []);
  const result = state.days[today];
  const nextDue = Object.values(state.words).map(word => word.dueOn).sort()[0];
  const nextDateLabel = nextDue && nextDue > today
    ? new Date(`${nextDue}T12:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
    : 'завтра';

  return (
    <div className="reading-practice">
      <nav className="practice-topline" aria-label="Навигация занятия">
        <Link href="/lessons">← Моя практика</Link>
        <span>Грузинское чтение</span>
      </nav>
      {!ready ? <div className="practice-loading" role="status">Готовим практику чтения…</div> : card && (session || feedback) ? (
        <>
          <ol className="practice-steps" aria-label="Этапы занятия">
            <li className={learning ? 'is-current' : 'is-complete'} aria-current={learning ? 'step' : undefined}><span>{learning ? '1' : '✓'}</span> Знакомимся</li>
            <li className={!learning ? 'is-current' : ''} aria-current={!learning ? 'step' : undefined}><span>2</span> Проверяем</li>
            <li><span>3</span> Готово</li>
          </ol>
          <div className="practice-question-heading">
            <p className="practice-eyebrow">{learning ? 'Карточка' : 'Проверка'} {feedback ? feedback.last ? count : index : index + 1} из {count}</p>
            <h1 ref={heading} tabIndex={-1}>{learning ? 'От букв — к слову.' : 'Как это читается?'}</h1>
            <p>{learning ? 'Разбери буквы, прочитай вслух и сверь чтение.' : 'Прочитай вслух. Затем выбери подходящую запись чтения.'}</p>
          </div>
          <div className="practice-progress" role="progressbar" aria-label={learning ? 'Знакомство со словами' : 'Проверка чтения'} aria-valuemin={0} aria-valuemax={count} aria-valuenow={learning ? index : feedback ? feedback.last ? count : index : index}>
            <span style={{ width: `${((learning ? index : feedback ? feedback.last ? count : index : index) / count) * 100}%` }} />
          </div>
          {learning ? (
            <>
              <button type="button" className={`practice-word-card ${revealed ? 'is-revealed' : ''}`} onClick={() => setRevealed(true)} aria-label={revealed ? `${card.ge}, читается ${card.reading}` : `${card.ge}. Показать чтение`}>
                <span className="practice-card-label">Урок {card.episodeId.replace('ep', '')} · {state.words[card.id] ? 'Повторение чтения' : 'Попробуй прочитать'}</span>
                <span className="practice-ge" lang="ka">{card.ge}</span>
                <span className="practice-meaning">{revealed ? card.reading : 'Нажми, чтобы сверить чтение'}</span>
              </button>
              <div className="practice-letter-help"><span>Звук буквы</span><div>{[...new Set(Array.from(card.ge))].filter(letter => geLetterToHint(letter, 'ru')).map(letter => <button type="button" key={letter} aria-label={`Озвучить букву ${letter}`} onClick={() => { setAudioError(false); void playLetterAudio({ audioSrc: geLetterAudioMap[letter], fallbackText: letter, onError: () => setAudioError(true) }); }}><span lang="ka">{letter}</span><small>{geLetterToHint(letter, 'ru')}</small></button>)}</div></div>
              {audioError && <p className="practice-footnote" role="status">Не удалось включить звук. Подсказки чтения доступны на карточке.</p>}
              {revealed && <details className="practice-word-meaning"><summary>А что это значит?</summary><p>{card.meaning}</p></details>}
              <button className="practice-primary" disabled={!revealed} onClick={continueLearning}>{index + 1 === count ? 'Проверить себя →' : 'Следующее слово →'}</button>
              <p className="practice-footnote">{revealed ? 'Русская запись — приблизительная опора. Звук буквы можно послушать выше.' : 'Сначала попробуй прочитать, затем открой подсказку.'}</p>
            </>
          ) : (
            <>
              <div className="practice-quiz-word" lang="ka">{card.ge}</div>
              <div className="practice-options" role="group" aria-label="Варианты чтения">
                {options.map((option, i) => (
                  <button key={option} type="button" disabled={!!feedback} onClick={() => choose(option)} className={`practice-option ${feedback && option === card.reading ? 'is-correct' : feedback && option === feedback.selected ? 'is-incorrect' : ''}`}>
                    <span className="practice-option-number" aria-hidden="true">{feedback && option === card.reading ? '✓' : i + 1}</span>{option}
                  </button>
                ))}
              </div>
              {feedback && <div className={`practice-feedback ${feedback.correct ? 'is-correct' : ''}`} role="status"><strong>{feedback.correct ? 'Верный вариант!' : 'Давай разберём ещё раз.'}</strong><span>{`${card.ge} → ${card.reading}.`}{!feedback.correct && ' Эта карточка вернётся в повторении.'}</span></div>}
              {feedback && <button className="practice-primary" onClick={nextQuestion}>{feedback.last ? 'Посмотреть результат →' : 'Дальше →'}</button>}
            </>
          )}
        </>
      ) : (
        <div className="practice-finish">
          <span className="practice-finish-mark" aria-hidden="true">✓</span>
          <p className="practice-eyebrow">{result ? 'Занятие завершено' : 'Повторение по плану'}</p>
          <h1>{result ? 'Буквы стали чуть знакомее.' : 'На сегодня всё повторено.'}</h1>
          <p>{result ? `Проверка чтения: ${result.correct} из ${result.total} верно с первого раза.` : 'Можно продолжить читать в уроках.'}</p>
          {result && <ul className="practice-result-words">{result.cardIds.map(id => { const item = cards.find(c => c.id === id); return item ? <li key={id}><span lang="ka">{item.ge}</span><span>{item.reading}</span></li> : null; })}</ul>}
          <div className="practice-next-note"><span className="practice-eyebrow">Следующий шаг</span><p>{result && result.correct < result.total ? 'Завтра ещё раз почитаем сочетания букв, которые пока путаются.' : `Следующее повторение — ${nextDateLabel}. Завтра можно почитать дальше.`}</p><small>Карточки для повторения появятся здесь автоматически.</small></div>
          <Link className="practice-primary" href="/lessons">К моей практике →</Link>
          <Link className="practice-text-link" href="/study/ep1">Хочу ещё — открыть карточки</Link>
        </div>
      )}
      <p className={`practice-storage-note ${saveFailed ? 'has-error' : ''}`} role={saveFailed ? 'status' : undefined}>{saveFailed ? 'Не удалось сохранить прогресс. Оставь страницу открытой, чтобы закончить занятие.' : 'Прогресс сохраняется в этом браузере. Регистрация не нужна.'}</p>
    </div>
  );
}
