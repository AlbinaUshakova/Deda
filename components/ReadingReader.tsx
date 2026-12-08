'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { planReaderTexts, readerKnowledge, type ReaderLesson } from '@/lib/reader';
import { PRACTICE_UPDATED, readPractice } from '@/lib/practiceStorage';
import { getSettings } from '@/lib/settings';
import { geLetterToHint, geTextToHint, type TransliterationMode } from '@/lib/transliteration';
import { geLetterAudioMap } from '@/lib/georgianAlphabet';
import { playLetterAudio, stopLetterAudioPlayback } from '@/lib/playLetterAudio';

export default function ReadingReader({ lessons, requestedLessonId }: { lessons: ReaderLesson[]; requestedLessonId?: string }) {
  const [lessonId, setLessonId] = useState(lessons.some(lesson => lesson.id === requestedLessonId) ? requestedLessonId! : lessons[0]?.id ?? 'ep1');
  const [source, setSource] = useState<'lesson' | 'archive'>('lesson');
  const [readIds, setReadIds] = useState<string[]>([]);
  const [allowNewLetters, setAllowNewLetters] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [ready, setReady] = useState(false);
  const [readingMode, setReadingMode] = useState<TransliterationMode>('ru');
  const [audioError, setAudioError] = useState(false);

  useEffect(() => {
    const update = () => { setReadIds(Object.keys(readPractice().words)); setReadingMode(getSettings().transliterationMode); setReady(true); };
    const state = readPractice();
    if (!requestedLessonId) {
      const active = state.active?.cardIds[0]?.split(':')[0];
      const latest = Object.entries(state.words).sort((a, b) => b[1].reviewedOn.localeCompare(a[1].reviewedOn))[0]?.[0].split(':')[0];
      if (lessons.some(lesson => lesson.id === (active ?? latest))) setLessonId((active ?? latest)!);
    }
    update();
    window.addEventListener(PRACTICE_UPDATED, update);
    window.addEventListener('storage', update);
    window.addEventListener('focus', update);
    window.addEventListener('deda:settings-updated', update);
    return () => {
      window.removeEventListener(PRACTICE_UPDATED, update);
      window.removeEventListener('storage', update);
      window.removeEventListener('focus', update);
      window.removeEventListener('deda:settings-updated', update);
      stopLetterAudioPlayback();
    };
  }, [lessons, requestedLessonId]);

  const knowledge = useMemo(() => readerKnowledge(lessons, lessonId, readIds, source), [lessons, lessonId, readIds, source]);
  const texts = useMemo(() => planReaderTexts(lessons, { lessonId, source, readIds, allowNewLetters }), [lessons, lessonId, source, readIds, allowNewLetters]);
  const text = texts[cursor % texts.length];
  const [openedHelpFor, setOpenedHelpFor] = useState<string | null>(null);
  const play = (letter: string) => {
    setAudioError(false);
    void playLetterAudio({ audioSrc: geLetterAudioMap[letter], fallbackText: letter, onError: () => setAudioError(true) });
  };

  return <div className="reader-workspace">
    <nav className="reader-nav" aria-label="Навигация читалки"><Link href="/lessons">← К урокам</Link><button type="button" onClick={() => window.dispatchEvent(new CustomEvent('deda:toggle-alphabet'))}>Алфавит со звуком</button></nav>
    <header className="reader-heading"><p className="ui-kicker">Читалка · ქართული</p><h1>Из букв складывается история.</h1><p>Короткие тексты из материала курса. Читай в своём темпе, а подсказки открывай, когда они нужны.</p></header>
    <div className="reader-layout">
      <aside className="reader-settings" aria-label="Основа текста">
        <h2>На чём потренируемся?</h2>
        <div className="reader-source" role="group" aria-label="Материал для чтения">
          <button type="button" aria-pressed={source === 'lesson'} onClick={() => { setSource('lesson'); setCursor(0); }}>Буквы урока</button>
          <button type="button" aria-pressed={source === 'archive'} onClick={() => { setSource('archive'); setCursor(0); }}>Прочитанные слова</button>
        </div>
        {source === 'lesson' ? <label className="reader-select-label">Урок<select value={lessonId} onChange={event => { setLessonId(event.target.value); setCursor(0); }}>{lessons.map((lesson, index) => <option key={lesson.id} value={lesson.id}>Урок {index + 1}</option>)}</select><span>Буквы выбранного и предыдущих уроков.</span></label> : <p className="reader-context">{ready ? `${knowledge.readCount} карточек из завершённых шагов чтения в этом браузере.` : 'Загружаем прочитанные карточки…'}</p>}
        <label className="reader-new-toggle"><input type="checkbox" checked={allowNewLetters} onChange={event => { setAllowNewLetters(event.target.checked); setCursor(0); }} /><span>Можно добавить новые буквы<small>Подсветим их в тексте. Нажми на букву, чтобы послушать звук.</small></span></label>
        <div className="reader-known"><span className="ui-kicker">Буквы для этого чтения</span><p lang="ka">{Array.from(knowledge.letters).join(' ') || '—'}</p></div>
        <p className="reader-context">Подбор учитывает знакомые буквы и слова. Текст может содержать новые слова из уже знакомых букв.</p>
      </aside>
      <section className="reader-paper" aria-live="polite" aria-busy={!ready}>
        {!ready ? <p role="status">Подбираем текст…</p> : text ? <>
          <div className="reader-paper-meta"><span className="ui-kicker">Короткое чтение</span><span>{cursor % texts.length + 1} / {texts.length}</span></div>
          <h2>{text.title}</h2>
          <div className="reader-passage" lang="ka">{text.lines.map((line, lineIndex) => <p key={line.ge}>{Array.from(line.ge).map((letter, index) => text.unfamiliarLetters.includes(letter) ? <button className="reader-unfamiliar" type="button" key={`${lineIndex}:${index}`} aria-label={`Новая буква ${letter}, звук ${geLetterToHint(letter, readingMode)}`} onClick={() => play(letter)}>{letter}</button> : <span key={`${lineIndex}:${index}`}>{letter}</span>)}{/[.!?…]$/.test(line.ge) ? '' : '.'}</p>)}</div>
          {text.unfamiliarLetters.length > 0 ? <div className="reader-letter-help"><p>Подсвечены новые буквы — нажми, чтобы послушать.</p><div>{text.unfamiliarLetters.map(letter => <button type="button" key={letter} onClick={() => play(letter)} aria-label={`Озвучить букву ${letter}`}><span lang="ka">{letter}</span><small>{geLetterToHint(letter, readingMode)}</small></button>)}</div></div> : <p className="reader-familiar-note">Все буквы входят в выбранный набор.</p>}
          <div className="reader-help"><button type="button" aria-expanded={openedHelpFor === text.id} onClick={() => setOpenedHelpFor(openedHelpFor === text.id ? null : text.id)}>Подсказки чтения и перевода {openedHelpFor === text.id ? '−' : '+'}</button>{openedHelpFor === text.id && <div>{text.lines.map(line => <div key={line.ge}><p>{geTextToHint(line.ge, readingMode)}</p><small>{line.meaning}</small></div>)}</div>}</div>
          <div className="reader-paper-actions"><button className="ui-button ui-button-primary" type="button" onClick={() => { setCursor(value => value + 1); setOpenedHelpFor(null); }} disabled={texts.length < 2}>Другой текст →</button><Link href={{ pathname: '/practice', query: { lesson: lessonId } }} className="ui-text-link">К шагу урока</Link></div>
        </> : <div className="reader-empty"><h2>{source === 'archive' && knowledge.readCount === 0 ? 'Здесь будут тексты из прочитанных слов.' : 'Для этого набора пока нет короткого текста.'}</h2><p>{source === 'archive' && knowledge.readCount === 0 ? 'Заверши первый шаг чтения. Его карточки станут основой для подбора текста.' : 'Можно разрешить новые буквы: мы подсветим их и поможем послушать звук.'}</p>{source === 'archive' && knowledge.readCount === 0 ? <Link className="ui-button ui-button-primary" href={{ pathname: '/practice', query: { lesson: lessonId } }}>К шагу урока →</Link> : <button type="button" className="ui-button ui-button-primary" onClick={() => setAllowNewLetters(true)}>Разрешить новые буквы</button>}</div>}
        {audioError && <p className="step-error" role="status">Не удалось включить звук. Запись чтения буквы остаётся доступной.</p>}
      </section>
    </div>
  </div>;
}
