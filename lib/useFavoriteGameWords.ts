'use client';

import { useEffect, useMemo, useState } from 'react';
import { filterFavoriteWords, parseFavoriteWords } from './favorites';

export function useFavoriteGameWords<T extends { ge: string }>(words: T[], episodeId: string) {
  const [favorites, setFavorites] = useState<Set<string> | null>(null);
  useEffect(() => {
    if (episodeId !== 'favorites') return;
    const update = () => {
      try { setFavorites(parseFavoriteWords(localStorage.getItem('deda_fav_ge'), localStorage.getItem('deda_favorite_words'))); }
      catch { setFavorites(new Set()); }
    };
    update();
    window.addEventListener('storage', update);
    window.addEventListener('focus', update);
    return () => { window.removeEventListener('storage', update); window.removeEventListener('focus', update); };
  }, [episodeId]);
  return useMemo(() => ({
    words: episodeId === 'favorites' ? filterFavoriteWords(words, favorites ?? new Set()) : words,
    ready: episodeId !== 'favorites' || favorites !== null,
  }), [words, episodeId, favorites]);
}
