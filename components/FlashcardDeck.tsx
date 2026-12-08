'use client';

import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { getSettings } from '@/lib/settings';
import { geLetterToHint, geTextToHint, type TransliterationMode } from '@/lib/transliteration';
import { practiceDate, visitReadingCard } from '@/lib/practice';
import { readPractice, savePractice } from '@/lib/practiceStorage';
import { readingCardId, readingLetters, resumeReadingIndex } from '@/lib/readingSequence';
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
  const [notice, setNotice] = useState('');
  const visible = cards;
  const card = visible[idx];
  const letterState = useMemo(() => readingLetters(visible, idx), [visible, idx]);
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
    <div className="reading-card-meta"><span className="flashcard-counter">{idx + 1} / {visible.length}</span></div>
    <input className="flashcard-seek" type="range" min={1} max={visible.length} value={idx + 1} aria-label="Позиция карточки" aria-valuetext={`${idx + 1} из ${visible.length}`} onChange={event=>{setNotice('');setIdx(Number(event.target.value)-1);}} style={{'--reading-position':`${visible.length > 1 ? idx / (visible.length - 1) * 100 : 100}%`} as CSSProperties}/>
    <div className="paired-study-cards" aria-live="polite" aria-atomic="true">
      <section className="paired-study-face paired-study-source" aria-label="Грузинский текст"><div className="paired-study-face-content"><div className={`paired-study-ge ${card.ge_text.length > 20 ? 'is-long' : ''}`} lang="ka">{Array.from(card.ge_text).map((letter, i) => letterState.added.includes(letter) ? <mark key={i}>{letter}</mark> : <span key={i}>{letter}</span>)}</div><div className="paired-study-translit">{geTextToHint(card.ge_text, readingMode)}</div></div></section>
      <section className="paired-study-face paired-study-translation" aria-label="Перевод"><div className="paired-study-face-content"><div className={`paired-study-ru ${(card.ru_meaning?.length ?? 0) > 25 ? 'is-long' : ''}`}>{card.ru_meaning}</div></div></section>
    </div>
    <div className="paired-study-footer"><button type="button" className="paired-study-nav" disabled={idx === 0} onClick={previous}>← Назад</button><button type="button" className="paired-study-nav" onClick={next}>Дальше →</button></div>
    <div className="reading-growing-letters" aria-label="Буквы со звуком"><div className="reading-letter-grid">{Object.keys(geLetterAudioMap).map(letter => knownLetters.has(letter) ? <button type="button" key={letter} className={`${currentLetters.has(letter)?'is-current':'is-muted'} ${letterState.added.includes(letter)?'is-new':''}`} aria-label={`${letterState.added.includes(letter)?'Новая буква':'Буква'} ${letter}, звук ${geLetterToHint(letter,readingMode)}${currentLetters.has(letter)?', в текущем слове':''}`} onClick={()=>{setNotice('');void playLetterAudio({audioSrc:geLetterAudioMap[letter],fallbackText:letter,onError:()=>setNotice('Звук пока недоступен.')});}}><span lang="ka">{letter}</span><small>{geLetterToHint(letter,readingMode)}</small>{letterState.added.includes(letter)&&<span className="reading-letter-new" aria-hidden="true">новая</span>}</button>:<span key={letter} className="reading-letter-locked" aria-hidden="true"/>)}</div></div>
    {notice && <p className="step-error" role="status">{notice}</p>}
  </section>;
}
