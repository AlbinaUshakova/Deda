'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import SoundIcon from './SoundIcon';
import { getSettings } from '@/lib/settings';
import { geLetterToHint, geTextToHint, type TransliterationMode } from '@/lib/transliteration';
import { practiceDate, visitReadingCard } from '@/lib/practice';
import { readPractice, savePractice } from '@/lib/practiceStorage';
import { readingCardId, readingLetters, resumeReadingIndex } from '@/lib/readingSequence';
import { geLetterAudioMap } from '@/lib/georgianAlphabet';
import { playLetterAudio, stopLetterAudioPlayback } from '@/lib/playLetterAudio';

type Card = { ge_text: string; ru_meaning?: string; sourceEpisodeId?: string; translit?: string; audio_url?: string; audio?: string };

export default function FlashcardDeck({ cards, episodeId = 'all' }: {
  cards: Card[];
  episodeId?: string;
}) {
  const [idx, setIdx] = useState(0);
  const [ready, setReady] = useState(false);
  const [readingMode, setReadingMode] = useState<TransliterationMode>('ru');
  const [notice, setNotice] = useState('');
  const [lettersOpen, setLettersOpen] = useState(false);
  const swipe = useRef<{x:number;y:number} | null>(null);
  useEffect(() => { const media=window.matchMedia('(max-width:760px)'); const sync=()=>setLettersOpen(!media.matches);sync();media.addEventListener('change',sync);return()=>media.removeEventListener('change',sync); }, []);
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
    stopLetterAudioPlayback();
    setIdx(value => Math.min(value + 1, visible.length - 1));
  }, [card, visible.length]);
  const previous = useCallback(() => { stopLetterAudioPlayback(); setNotice(''); setIdx(value => Math.max(0, value - 1)); }, []);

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

  const last = idx === visible.length - 1;
  const wordLetters = [...currentLetters].filter(letter => letter in geLetterAudioMap);
  const audio = card.audio_url ?? card.audio;
  const letterButton = (letter: string) => <button type="button" key={letter} className={`${currentLetters.has(letter)?'is-current':'is-muted'} ${letterState.added.includes(letter)?'is-new':''}`} aria-label={`${letterState.added.includes(letter)?'Новая буква':'Буква'} ${letter}, звук ${geLetterToHint(letter,readingMode)}${currentLetters.has(letter)?', в текущем слове':''}`} onClick={()=>{setNotice('');void playLetterAudio({audioSrc:geLetterAudioMap[letter],fallbackText:letter,onError:()=>setNotice('Звук пока недоступен.')});}}><span lang="ka">{letter}</span><small>{geLetterToHint(letter,readingMode)}</small>{letterState.added.includes(letter)&&<span className="reading-letter-new" aria-hidden="true">новая</span>}</button>;
  return <section className="paired-study-stage continuous-reading" aria-label="Чтение" onKeyDown={event => {
    if (event.altKey || event.ctrlKey || event.metaKey || (event.target as HTMLElement).closest('input')) return;
    if (event.key === 'ArrowRight') { event.preventDefault(); event.stopPropagation(); next(); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); event.stopPropagation(); previous(); }
  }}>
    <div className="reading-card-meta"><span className="flashcard-counter">{idx + 1} / {visible.length}</span></div>
    <input className="flashcard-seek" type="range" min={1} max={visible.length} value={idx + 1} aria-label="Позиция карточки" aria-valuetext={`${idx + 1} из ${visible.length}`} onChange={event=>{setNotice('');setIdx(Number(event.target.value)-1);}} style={{'--reading-position':`${visible.length > 1 ? idx / (visible.length - 1) * 100 : 100}%`} as CSSProperties}/>
    <div className="paired-study-cards" aria-live="polite" aria-atomic="true"
      onPointerDown={event=>{ if(!window.matchMedia('(max-width:760px)').matches || (event.target as HTMLElement).closest('button,a'))return; swipe.current={x:event.clientX,y:event.clientY};event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerUp={event=>{const start=swipe.current;swipe.current=null;if(!start)return;const dx=event.clientX-start.x,dy=event.clientY-start.y;if(Math.abs(dx)>=64 && Math.abs(dx)>Math.abs(dy)*1.5){if(dx<0)next();else previous();}}}
      onPointerCancel={()=>{swipe.current=null;}}>
      <section className="paired-study-face paired-study-source" aria-label="Грузинский текст"><div className="paired-study-face-content"><div className={`paired-study-ge ${card.ge_text.length > 20 ? 'is-long' : ''}`} lang="ka">{Array.from(card.ge_text).map((letter, i) => letterState.added.includes(letter) ? <mark key={i}>{letter}</mark> : <span key={i}>{letter}</span>)}</div><div className="paired-study-translit">{geTextToHint(card.ge_text, readingMode)}</div>{audio&&<button type="button" className="study-word-audio" aria-label={`Озвучить ${card.ge_text}`} onClick={()=>void playLetterAudio({audioSrc:audio,fallbackText:card.ge_text,onError:()=>setNotice('Звук пока недоступен.')})}><SoundIcon/></button>}</div></section>
      <section className="paired-study-face paired-study-translation" aria-label="Перевод"><div className="paired-study-face-content"><div className={`paired-study-ru ${(card.ru_meaning?.length ?? 0) > 25 ? 'is-long' : ''}`}>{card.ru_meaning?.toLocaleLowerCase('ru-RU')}</div></div></section>
    </div>
    <div className="reading-current-letters" aria-label="Буквы текущего слова">{wordLetters.map(letterButton)}</div>
    <div className={`paired-study-footer ${last?'is-complete':''}`}><button type="button" className="paired-study-nav" disabled={idx === 0} onClick={previous}>← Назад</button>{last?<div className="reading-complete" role="status"><p>Все карточки пройдены</p><div><Link href="/play/all" className="ui-button ui-button-primary">Играть</Link><button type="button" className="ui-button ui-button-secondary" onClick={()=>setIdx(0)}>Начать сначала</button></div></div>:<button type="button" className="paired-study-nav paired-study-next" onClick={next}>Дальше →</button>}</div>
    <details className="reading-growing-letters" open={lettersOpen} onToggle={event=>setLettersOpen(event.currentTarget.open)}><summary>Мои буквы <span>{knownLetters.size} / 33</span></summary><div className="reading-letter-scroll"><div className="reading-letter-grid" aria-label="Буквы со звуком">{Object.keys(geLetterAudioMap).map(letter => knownLetters.has(letter) ? letterButton(letter) : <span key={letter} className="reading-letter-locked" aria-hidden="true"/>)}</div></div></details>
    {notice && <p className="step-error" role="status">{notice}</p>}
  </section>;
}
