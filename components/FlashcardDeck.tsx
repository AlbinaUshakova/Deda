'use client';

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { getSettings } from '@/lib/settings';
import { geLetterToHint, geTextToHint, type TransliterationMode } from '@/lib/transliteration';
import { practiceDate, visitReadingCard } from '@/lib/practice';
import { readPractice, savePractice } from '@/lib/practiceStorage';
import { readingCardId, readingLetters, readingLessonRanges, resumeReadingIndex } from '@/lib/readingSequence';
import { geLetterAudioMap } from '@/lib/georgianAlphabet';
import { playLetterAudio, stopLetterAudioPlayback } from '@/lib/playLetterAudio';

type Card = { ge_text: string; ru_meaning?: string; sourceEpisodeId?: string; translit?: string };

export default function FlashcardDeck({ cards, episodeId = 'all' }: {
  cards: Card[];
  episodeId?: string;
}) {
  const [idx, setIdx] = useState(0);
  const [ready, setReady] = useState(false);
  const [readingMode, setReadingMode] = useState<TransliterationMode>('ru');
  const [showReading, setShowReading] = useState(true);
  const [notice, setNotice] = useState('');
  const visible = cards;
  const card = visible[idx];
  const letterState = useMemo(() => readingLetters(visible, idx), [visible, idx]);
  const lessons = useMemo(() => readingLessonRanges(visible, episodeId), [visible, episodeId]);
  const currentLessonIndex = Math.max(0, lessons.findIndex(lesson => idx >= lesson.start && idx < lesson.end));
  const currentLesson = lessons[currentLessonIndex];
  const currentLetters=new Set(Array.from(card?.ge_text ?? ''));
  const knownLetters=new Set(letterState.letters);

  useEffect(() => {
    const sync = () => {
      setReadingMode(getSettings().transliterationMode);
    };
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('deda:settings-updated', sync);
    return () => { window.removeEventListener('storage', sync); window.removeEventListener('deda:settings-updated', sync); stopLetterAudioPlayback(); };
  }, []);

  useEffect(() => {
    const state = readPractice();
    setIdx(resumeReadingIndex(visible, episodeId, state.words, state.reading));
    setReady(true);
  }, [visible, episodeId]);

  useEffect(() => {
    if (!ready || !card) return;
    const previous = readPractice();
    const next = visitReadingCard(previous, episodeId, readingCardId(card, episodeId), practiceDate());
    if (next !== previous && !savePractice(next)) setNotice('Не удалось сохранить место чтения.');
  }, [ready, card, episodeId]);

  const next = useCallback(() => {
    if (!card) return;
    setNotice('');
    setIdx(value => (value + 1) % visible.length);
  }, [card, visible.length]);
  const previous = useCallback(() => { setNotice(''); setIdx(value => Math.max(0, value - 1)); }, []);

  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || (event.target as HTMLElement)?.closest('input,textarea,select,button,a,[contenteditable="true"]')) return;
      if (event.key === 'ArrowRight') { event.preventDefault(); next(); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); previous(); }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [next, previous]);

  if (!ready) return <p className="learning-empty" role="status">Загружаем карточки…</p>;
  if (!card) return <p className="learning-empty" role="status">Карточки пока недоступны.</p>;

  return <section className="paired-study-stage continuous-reading" aria-label="Чтение" onKeyDown={event => {
    if (event.altKey || event.ctrlKey || event.metaKey || (event.target as HTMLElement).closest('input')) return;
    if (event.key === 'ArrowRight') { event.preventDefault(); event.stopPropagation(); next(); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); event.stopPropagation(); previous(); }
  }}>
    <div className="reading-card-meta"><span className="reading-lesson-title">Урок {currentLesson?.number}</span><span className="flashcard-counter">{idx + 1} / {visible.length}</span></div>
    <div className="reading-lesson-seek" style={{'--reading-lesson-color':`var(--lesson-color-${currentLessonIndex%9+1})`} as CSSProperties}>
      <div className="reading-lesson-track" aria-hidden="true">{lessons.map((lesson, index) => <span key={lesson.id} className="reading-lesson-segment" data-lesson={lesson.number} style={{flexGrow:lesson.end-lesson.start,'--lesson-color':`var(--lesson-color-${index%9+1})`} as CSSProperties}><span style={{width:`${Math.max(0,Math.min(1,(idx-lesson.start+1)/(lesson.end-lesson.start)))*100}%`}}/></span>)}</div>
      <input className="flashcard-seek lesson-seek-input" type="range" min={1} max={visible.length} value={idx + 1} aria-label="Позиция карточки" aria-describedby="reading-game-scope" aria-valuetext={`Урок ${currentLesson?.number}, карточка ${idx-(currentLesson?.start ?? 0)+1} из ${(currentLesson?.end ?? visible.length)-(currentLesson?.start ?? 0)}; ${idx + 1} из ${visible.length}`} onChange={event=>{setNotice('');stopLetterAudioPlayback();setIdx(Number(event.target.value)-1);}}/>
      <div className="reading-lesson-numbers" aria-hidden="true">{lessons.map((lesson,index)=><span key={lesson.id} className={lesson===currentLesson?'is-current':''} style={{flexGrow:lesson.end-lesson.start,'--lesson-color':`var(--lesson-color-${index%9+1})`} as CSSProperties}>{lesson.number}</span>)}</div>
      <p id="reading-game-scope" className="reading-game-scope" role="status" aria-atomic="true">В игре: <strong>{currentLessonIndex===0 ? `урок ${currentLesson?.number}` : `уроки ${lessons[0]?.number}–${currentLesson?.number}`} · {currentLesson?.end} карточек</strong></p>
    </div>
    <div className="paired-study-cards" aria-live="polite" aria-atomic="true">
      <section className="paired-study-face paired-study-source" aria-label="Грузинский текст"><div className="paired-study-face-content"><div className={`paired-study-ge ${card.ge_text.length > 20 ? 'is-long' : ''}`} lang="ka">{Array.from(card.ge_text).map((letter, i) => letterState.added.includes(letter) ? <mark key={i}>{letter}</mark> : <span key={i}>{letter}</span>)}</div>
        <div className="paired-study-reading">
          <div id="reading-transliteration" className={`paired-study-translit ${showReading ? '' : 'is-hidden'}`} aria-hidden={!showReading}>{geTextToHint(card.ge_text, readingMode)}</div>
          <button type="button" className="reading-visibility-toggle" aria-label={showReading ? 'Скрыть чтение' : 'Показать чтение'} title={showReading ? 'Скрыть чтение' : 'Показать чтение'} aria-pressed={showReading} aria-controls="reading-transliteration" onClick={()=>setShowReading(value=>!value)}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>{!showReading&&<path d="m3 3 18 18"/>}</svg>
          </button>
        </div>
      </div></section>
      <section className="paired-study-face paired-study-translation" aria-label="Перевод"><div className="paired-study-face-content"><div className={`paired-study-ru ${(card.ru_meaning?.length ?? 0) > 25 ? 'is-long' : ''}`}>{card.ru_meaning}</div></div></section>
    </div>
    <div className="paired-study-footer"><button type="button" className="paired-study-nav" disabled={idx === 0} onClick={previous}>← Назад</button><button type="button" className="paired-study-nav" onClick={next}>Дальше →</button></div>
    <div className="reading-growing-letters" aria-label="Буквы со звуком"><div className="reading-letter-grid">{Object.keys(geLetterAudioMap).map(letter => knownLetters.has(letter) ? <button type="button" key={letter} className={`${currentLetters.has(letter)?'is-current':'is-muted'} ${letterState.added.includes(letter)?'is-new':''}`} aria-label={`${letterState.added.includes(letter)?'Новая буква':'Буква'} ${letter}, звук ${geLetterToHint(letter,readingMode)}${currentLetters.has(letter)?', в текущем слове':''}`} onClick={()=>{setNotice('');void playLetterAudio({audioSrc:geLetterAudioMap[letter],fallbackText:letter,onError:()=>setNotice('Звук пока недоступен.')});}}><span lang="ka">{letter}</span><small>{geLetterToHint(letter,readingMode)}</small>{letterState.added.includes(letter)&&<span className="reading-letter-new" aria-hidden="true">новая</span>}</button>:<span key={letter} className="reading-letter-locked" aria-hidden="true"/>)}</div></div>
    {notice && <p className="step-error" role="status">{notice}</p>}
  </section>;
}
