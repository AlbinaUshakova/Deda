'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Route } from 'next';
import { getSettings } from '@/lib/settings';
import { geLetterToHint, geTextToHint, type TransliterationMode } from '@/lib/transliteration';
import { parseFavoriteWords } from '@/lib/favorites';
import { practiceDate, visitReadingCard } from '@/lib/practice';
import { readPractice, savePractice } from '@/lib/practiceStorage';
import { readingCardId, readingLetters, resumeReadingIndex } from '@/lib/readingSequence';
import { geLetterAudioMap } from '@/lib/georgianAlphabet';
import { playLetterAudio, stopLetterAudioPlayback } from '@/lib/playLetterAudio';
import { trackEvent } from '@/lib/analytics';

type Card = { ge_text: string; ru_meaning?: string; sourceEpisodeId?: string; translit?: string };

export default function FlashcardDeck({ cards, episodeId = 'all', playHref }: {
  cards: Card[];
  episodeId?: string;
  playHref?: Route;
}) {
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const [ready, setReady] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [readingMode, setReadingMode] = useState<TransliterationMode>('ru');
  const [notice, setNotice] = useState('');
  const isFavorites = episodeId === 'favorites';
  const visible = useMemo(() => isFavorites ? cards.filter(card => favorites.has(card.ge_text)) : cards, [cards, favorites, isFavorites]);
  const gameHref = playHref ?? `/play/${episodeId}` as Route;
  const card = visible[idx];
  const letterState = useMemo(() => readingLetters(visible, idx), [visible, idx]);

  useEffect(() => {
    const sync = () => {
      try { setFavorites(parseFavoriteWords(localStorage.getItem('deda_fav_ge'), localStorage.getItem('deda_favorite_words'))); } catch { setFavorites(new Set()); }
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
    if (idx === visible.length - 1) router.push(gameHref);
    else setIdx(value => value + 1);
  }, [card, idx, visible.length, router, gameHref]);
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

  function toggleFavorite() {
    if (!card) return;
    const updated = new Set(favorites);
    if (updated.has(card.ge_text)) updated.delete(card.ge_text); else updated.add(card.ge_text);
    try {
      localStorage.setItem('deda_fav_ge', JSON.stringify([...updated]));
      // Migrate the older list so removing an old favorite stays removed.
      localStorage.removeItem('deda_favorite_words');
      setFavorites(updated);
      window.dispatchEvent(new CustomEvent('deda:favorites-updated'));
      trackEvent('toggle_favorite', { episode_id: episodeId, word: card.ge_text, source: 'flashcards', action: updated.has(card.ge_text) ? 'add' : 'remove' });
    } catch { setNotice('Не удалось сохранить избранное.'); }
  }

  if (!ready) return <p className="learning-empty" role="status">Загружаем карточки…</p>;
  if (!card) return <div className="paired-study-empty"><h2>{isFavorites ? 'В избранном пока пусто' : 'Карточек пока нет'}</h2><p>Сохраняй нужные карточки звёздочкой.</p><Link className="ui-button ui-button-primary" href="/study/all">Читать →</Link></div>;

  return <section className="paired-study-stage continuous-reading" aria-label="Чтение" onKeyDown={event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowRight') { event.preventDefault(); event.stopPropagation(); next(); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); event.stopPropagation(); previous(); }
  }}>
    <div className="reading-card-meta"><span className="flashcard-counter">{idx + 1} / {visible.length}</span><button type="button" className="reading-favorite" aria-label={favorites.has(card.ge_text) ? 'Убрать из избранного' : 'В избранное'} aria-pressed={favorites.has(card.ge_text)} onClick={toggleFavorite}>{favorites.has(card.ge_text) ? '★' : '☆'}</button></div>
    <div className="flashcard-progress" role="progressbar" aria-label="Место чтения" aria-valuemin={1} aria-valuemax={visible.length} aria-valuenow={idx + 1}><div className="flashcard-progress-fill" style={{width:`${(idx + 1) / visible.length * 100}%`}} /></div>
    <div className="paired-study-cards" aria-live="polite" aria-atomic="true">
      <section className="paired-study-face paired-study-source"><span className="paired-study-caption">ქართული</span><div className="paired-study-face-content"><div className={`paired-study-ge ${card.ge_text.length > 20 ? 'is-long' : ''}`} lang="ka">{Array.from(card.ge_text).map((letter, i) => letterState.added.includes(letter) ? <mark key={i}>{letter}</mark> : <span key={i}>{letter}</span>)}</div><div className="paired-study-translit">{geTextToHint(card.ge_text, readingMode)}</div></div></section>
      <section className="paired-study-face paired-study-translation"><span className="paired-study-caption">Перевод</span><div className="paired-study-face-content"><div className={`paired-study-ru ${(card.ru_meaning?.length ?? 0) > 25 ? 'is-long' : ''}`}>{card.ru_meaning}</div></div></section>
    </div>
    <div className="paired-study-footer"><button type="button" className="paired-study-nav" disabled={idx === 0} onClick={previous}>← Назад</button><button type="button" className="paired-study-nav" onClick={next}>{idx === visible.length - 1 ? 'Играть' : 'Дальше'} →</button></div>
    <div className="reading-growing-letters" aria-label="Буквы со звуком"><div>{letterState.letters.map(letter => <button type="button" key={letter} className={letterState.added.includes(letter) ? 'is-new' : ''} aria-label={`${letterState.added.includes(letter) ? 'Новая буква' : 'Буква'} ${letter}, звук ${geLetterToHint(letter, readingMode)}`} onClick={() => { setNotice(''); void playLetterAudio({audioSrc:geLetterAudioMap[letter],fallbackText:letter,onError:()=>setNotice('Звук пока недоступен.')}); }}><span lang="ka">{letter}</span><small>{geLetterToHint(letter, readingMode)}</small></button>)}</div>{letterState.added.length > 0 && <span className="reading-new-label">{letterState.added.length > 1 ? 'Новые буквы' : 'Новая буква'} · {letterState.added.join(' ')}</span>}</div>
    {notice && <p className="step-error" role="status">{notice}</p>}
  </section>;
}
