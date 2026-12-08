'use client';

import { useEffect, useMemo, useState } from 'react';
import { filterFavoriteWords, parseFavoriteWords } from './favorites';
import { PRACTICE_UPDATED, readPractice } from './practiceStorage';
import { readGameWords } from './readingSequence';

export function useFavoriteGameWords<T extends { ge: string; sourceEpisodeId?: string }>(words: T[], episodeId: string) {
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const update = () => {
      const same = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every(value => b.has(value));
      try { const next = parseFavoriteWords(localStorage.getItem('deda_fav_ge'), localStorage.getItem('deda_favorite_words')); setFavorites(previous => same(previous, next) ? previous : next); } catch { setFavorites(previous => previous.size ? new Set() : previous); }
      const next = new Set(Object.keys(readPractice().words));
      setReadIds(previous => same(previous, next) ? previous : next);
      setReady(true);
    };
    update();
    window.addEventListener('storage', update);
    window.addEventListener('focus', update);
    window.addEventListener(PRACTICE_UPDATED, update);
    window.addEventListener('deda:favorites-updated', update);
    return () => { window.removeEventListener('storage', update); window.removeEventListener('focus', update); window.removeEventListener(PRACTICE_UPDATED, update); window.removeEventListener('deda:favorites-updated', update); };
  }, [episodeId]);
  return useMemo(() => ({
    words: episodeId === 'favorites' ? filterFavoriteWords(words, favorites) : readGameWords(words, episodeId, readIds),
    ready,
  }), [words, episodeId, favorites, readIds, ready]);
}
