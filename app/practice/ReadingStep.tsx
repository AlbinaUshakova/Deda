'use client';

import Link from 'next/link';
import DiscoverySignal from '@/components/DiscoverySignal';
import { useEffect, useMemo, useRef, useState } from 'react';
import { answerOptions, answerPractice, beginPractice, emptyPractice, learnPracticeWord, planPractice, practiceDate, type PracticeCard, type PracticeState } from '@/lib/practice';
import { readPractice, savePractice } from '@/lib/practiceStorage';
import { geLetterToHint, geTextToHint, type TransliterationMode } from '@/lib/transliteration';
import { getSettings } from '@/lib/settings';
import { getLocalProgress } from '@/lib/supabase';
import { playLetterAudio, stopLetterAudioPlayback } from '@/lib/playLetterAudio';
import { geLetterAudioMap } from '@/lib/georgianAlphabet';
import { trackEvent } from '@/lib/analytics';

type Lesson = { id: string; title: string; letters: string[] };
type Feedback = { card: PracticeCard; selected: string; options: string[]; correct: boolean; position: number; total: number; last: boolean };

export default function ReadingStep({ cards: sourceCards, lessons, requestedLessonId }: { cards: PracticeCard[]; lessons: Lesson[]; requestedLessonId?: string }) {
  const [state, setState] = useState<PracticeState>(emptyPractice);
  const [lessonId, setLessonId] = useState(requestedLessonId ?? lessons[0]?.id ?? 'ep1');
  const [readingMode, setReadingMode] = useState<TransliterationMode>('ru');
  const [ready, setReady] = useState(false);
  const [intro, setIntro] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [today, setToday] = useState('');
  const locked = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const cards = useMemo(() => sourceCards.filter(card => card.episodeId === lessonId).map(card => ({...card,reading:geTextToHint(card.ge,readingMode)})),[sourceCards,lessonId,readingMode]);
  const lessonIndex = Math.max(0,lessons.findIndex(lesson => lesson.id === lessonId));
  const lesson = lessons[lessonIndex];
  const lessonNumber = lessonIndex + 1;

  useEffect(() => {
    const day = practiceDate();
    const previous = readPractice();
    const settings = getSettings();
    const oldProgress = getLocalProgress();
    const recommended = lessons.find(item => {
      const total = sourceCards.filter(card => card.episodeId === item.id).length;
      const count = Object.keys(previous.words).filter(id => id.startsWith(`${item.id}:`)).length;
      return count < total && (oldProgress.find(row => row.episodeId === item.id)?.best ?? 0) < settings.lessonTargetScore;
    });
    const activeId = previous.active?.cardIds[0]?.split(':')[0];
    const selected = activeId && lessons.some(item => item.id === activeId) ? activeId : requestedLessonId ?? recommended?.id ?? lessons[0]?.id;
    setLessonId(selected);
    setReadingMode(settings.transliterationMode);
    const pool = sourceCards.filter(card => card.episodeId === selected);
    const next = beginPractice(pool,previous,day,!!requestedLessonId);
    setState(next);
    setIntro(!!next.active && next.active.learned === 0 && next.active.answers.length === 0);
    setSaveFailed(!savePractice(next));
    setToday(day);
    setReady(true);
  },[sourceCards,lessons,requestedLessonId]);

  useEffect(() => {
    const settings = () => setReadingMode(getSettings().transliterationMode);
    const refresh = () => {
      setToday(practiceDate());
      if (saveFailed) return;
      const latest = readPractice();
      if (latest.active && !latest.active.cardIds.every(id => id.startsWith(`${lessonId}:`))) return;
      setState(latest);
      setFeedback(null);
      setRevealed(false);
      locked.current = false;
    };
    window.addEventListener('deda:settings-updated',settings);
    window.addEventListener('storage',refresh);
    window.addEventListener('focus',refresh);
    return () => {
      window.removeEventListener('deda:settings-updated',settings);
      window.removeEventListener('storage',refresh);
      window.removeEventListener('focus',refresh);
      stopLetterAudioPlayback();
    };
  },[lessonId,saveFailed]);

  const session = state.active;
  const learning = !!session && session.learned < session.cardIds.length;
  const index = session ? learning ? session.learned : session.answers.length : 0;
  const card = feedback?.card ?? cards.find(item => item.id === session?.cardIds[index]);
  const count = feedback?.total ?? session?.cardIds.length ?? 5;
  const position = feedback?.position ?? index + 1;
  const options = feedback?.options ?? (card ? answerOptions(card,cards.slice(0,Math.max(5,cards.findIndex(item => item.id === card.id)+1)),session?.id ?? today) : []);
  const dayResult = state.days[today];
  const result = dayResult?.cardIds.some(id => id.startsWith(`${lessonId}:`)) ? dayResult : undefined;
  const readCount = Object.keys(state.words).filter(id => id.startsWith(`${lessonId}:`)).length;
  const remaining = planPractice(cards,state,today);
  const lessonDone = cards.length > 0 && readCount >= cards.length;
  const stepLetters = [...new Set((session?.cardIds ?? []).flatMap(id => Array.from(cards.find(item => item.id === id)?.ge ?? '')))].filter(letter => geLetterToHint(letter,readingMode));

  function commit(next: PracticeState) { setState(next); setSaveFailed(!savePractice(next)); }
  function play(letter: string) {
    setAudioError(false);
    void playLetterAudio({audioSrc:geLetterAudioMap[letter],fallbackText:letter,onError:()=>setAudioError(true)});
  }
  function start() {
    setIntro(false);
    trackEvent('start_reading_practice',{episode_id:lessonId,cards_total:session?.cardIds.length,lesson_cards_reviewed:readCount});
  }
  function nextCard() {
    if (!revealed || locked.current) return;
    locked.current = true;
    commit(learnPracticeWord(state));
    setRevealed(false);
    heading.current?.focus();
    requestAnimationFrame(()=>{locked.current=false;});
  }
  function choose(selected: string) {
    if (!card || feedback || locked.current || learning) return;
    locked.current=true;
    const correct=selected===card.reading;
    const next=answerPractice(state,correct,practiceDate());
    setFeedback({card,selected,options,correct,position:index+1,total:count,last:next.active===null});
    setToday(practiceDate());
    commit(next);
    trackEvent('answer_reading_practice',{episode_id:lessonId,correct,question_number:index+1});
    if(!next.active) trackEvent('complete_reading_practice',{episode_id:lessonId,first_try_correct:next.days[practiceDate()]?.correct,cards_total:count});
  }
  function continueLesson() {
    commit(beginPractice(cards,state,practiceDate(),true));
    setIntro(true);
    setFeedback(null);
    setRevealed(false);
    locked.current=false;
    window.scrollTo({top:0,behavior:'instant'});
  }

  return <div className="reading-step">
    <nav className="step-nav" aria-label="Путь обучения"><Link href="/lessons">← К урокам</Link><span>Урок {lessonNumber} <span className="ui-muted">/ {lessons.length}</span></span><Link href={{pathname:'/'+ 'study/' + lessonId}}>Карточки урока ↗</Link></nav>
    <div className="step-course-progress"><div><span>Чтение в уроке {lessonNumber}</span><span>{readCount} / {cards.length} разобрано</span></div><div role="progressbar" aria-label="Прогресс чтения в уроке" aria-valuemin={0} aria-valuemax={cards.length} aria-valuenow={readCount}><span style={{width:`${cards.length ? readCount/cards.length*100 : 0}%`}}/></div></div>
    {!ready ? <div className="step-loading" role="status">Готовим шаг урока…</div> : intro && session ? <section className="step-intro">
      <p className="ui-kicker">Урок {lessonNumber} · короткий шаг</p><h1>Вот из чего<br/>сложится чтение.</h1><p>Это часть урока {lessonNumber}. Сейчас разберём {session.cardIds.length} карточек из {cards.length}. Во всех встречаются эти буквы:</p>
      <div className="step-intro-letters">{stepLetters.map(letter=><button type="button" key={letter} aria-label={`Озвучить букву ${letter}`} onClick={()=>play(letter)}><span lang="ka">{letter}</span><small>{geLetterToHint(letter,readingMode)}</small></button>)}</div>
      <p className="step-intro-hint">Нажми на букву, чтобы послушать звук.</p>
      <div className="step-intro-preview"><span className="ui-kicker">А затем прочитаем</span><p lang="ka">{session.cardIds.slice(0,3).map(id=>cards.find(item=>item.id===id)?.ge).join('  ·  ')}</p></div>
      <button className="ui-button ui-button-primary" onClick={start}>Начать этот шаг <span aria-hidden="true">→</span></button><p className="step-small-note">Разбор букв → чтение с подсказкой → проверка без неё</p>
    </section> : card && (session || feedback) ? <section className="step-exercise">
      <div className="step-exercise-heading"><p className="ui-kicker">Урок {lessonNumber} · {learning ? 'читаем вместе' : 'проверяем чтение'}</p><span>{position} / {count}</span></div>
      <h1 ref={heading} tabIndex={-1}>{learning ? 'Попробуй прочитать.' : 'Как это читается?'}</h1><p className="step-instruction">{learning ? 'Сначала вслух. Потом нажми на карточку и сверь чтение.' : 'Прочитай по-грузински и выбери подходящую запись.'}</p>
      {learning ? <>
        <button className={`step-reading-card ${revealed ? 'is-revealed' : ''}`} aria-label={revealed ? `${card.ge}, читается ${card.reading}` : `${card.ge}. Показать чтение`} onClick={()=>setRevealed(true)}><span className="step-card-label">Урок {lessonNumber} · {state.words[card.id] ? 'Повторяем' : 'Складываем буквы'}</span><span lang="ka" className="step-georgian">{card.ge}</span><span className="step-reading">{revealed ? card.reading : 'Нажми, чтобы сверить чтение'}</span></button>
        <div className="step-letter-strip"><span>Нужен звук буквы?</span><div>{[...new Set(Array.from(card.ge))].filter(letter=>geLetterToHint(letter,readingMode)).map(letter=><button type="button" key={letter} aria-label={`Озвучить букву ${letter}`} onClick={()=>play(letter)}><span lang="ka">{letter}</span><small>{geLetterToHint(letter,readingMode)}</small></button>)}</div></div>
        {revealed && <details className="step-meaning"><summary>А что это значит?</summary><p>{card.meaning}</p></details>}
        <button className="ui-button ui-button-primary step-next" disabled={!revealed} onClick={nextCard}>{index+1===count ? 'Проверить себя' : 'Дальше'} <span aria-hidden="true">→</span></button>
        <p className="step-small-note">Транскрипция — опора для чтения. Точный звук буквы можно послушать выше.</p>
      </> : <><div className="step-quiz-word" lang="ka">{card.ge}</div><div className="step-answer-options" role="group" aria-label="Варианты чтения">{options.map((option,i)=><button key={option} disabled={!!feedback} className={`${feedback && option===card.reading ? 'is-correct' : ''} ${feedback && option===feedback.selected && !feedback.correct ? 'is-wrong' : ''}`} onClick={()=>choose(option)}><span aria-hidden="true">{feedback && option===card.reading ? '✓' : i+1}</span>{option}</button>)}</div>{feedback && <div className={`step-feedback ${feedback.correct ? 'is-correct' : ''}`} role="status"><strong>{feedback.correct ? <DiscoverySignal label="Ага, верно!"/> : 'Давай разберём ещё раз.'}</strong><span>{card.ge} → {card.reading}</span></div>}{feedback && <button className="ui-button ui-button-primary step-next" onClick={()=>{setFeedback(null);locked.current=false;heading.current?.focus();}}>{feedback.last ? 'Результат шага' : 'Дальше'} →</button>}</>}
    </section> : <section className="step-result">
      <span className="step-result-mark" aria-hidden="true">✓</span><p className="ui-kicker">Урок {lessonNumber} · {lessonDone ? 'все карточки разобраны' : 'ещё один шаг'}</p><h1>{result ? 'Чтение становится знакомее.' : 'Этот шаг уже разобран.'}</h1>{result && <p>Проверка: {result.correct} из {result.total} верно с первого раза.</p>}
      {result && <ul className="step-result-list">{result.cardIds.map(id=>{const item=cards.find(card=>card.id===id);return item ? <li key={id}><span lang="ka">{item.ge}</span><span>{item.reading}</span></li> : null;})}</ul>}
      <div className="step-result-context"><strong>Урок {lessonNumber}: {readCount} из {cards.length} карточек разобрано</strong><p>{lessonDone ? 'Все карточки урока знакомы. Можно перейти к следующему или закрепить чтение в игре.' : 'Дальше — следующие сочетания букв этого же урока. Продолжай сейчас или вернись позже.'}</p></div>
      {remaining.length>0 ? <button className="ui-button ui-button-primary step-next" onClick={continueLesson}>Продолжить урок {lessonNumber} →</button> : lessons[lessonIndex+1] ? <Link className="ui-button ui-button-primary step-next" href={{pathname:'/practice',query:{lesson:lessons[lessonIndex+1].id}}}>Перейти к уроку {lessonNumber+1} →</Link> : <Link className="ui-button ui-button-primary step-next" href={{pathname:'/'+ 'play/' + lessonId}}>Закрепить в игре →</Link>}
      <div className="step-result-actions"><Link href={{pathname:'/reader',query:{lesson:lessonId}}}>Почитать текст ↗</Link><Link href="/lessons">Ко всем урокам</Link><Link href={{pathname:'/'+ 'play/' + lessonId}}>Игра этого урока ↗</Link></div>
    </section>}
    {audioError && <p className="step-error" role="status">Не удалось включить звук. Подсказка чтения доступна на карточке.</p>}
    <p className={`step-storage ${saveFailed ? 'step-error' : ''}`} role={saveFailed ? 'status' : undefined}>{saveFailed ? 'Не удалось сохранить прогресс. Оставь страницу открытой, чтобы закончить шаг.' : 'Место в уроке сохраняется в этом браузере.'}</p>
  </div>;
}
