'use client';

import { useEffect, useMemo, useState } from 'react';
import { PRACTICE_UPDATED, readPractice } from './practiceStorage';
import { readGameWords } from './readingSequence';

export function useReadingGameWords<T extends { ge: string; sourceEpisodeId?: string }>(words: T[], episodeId: string) {
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const update = () => {
      const next = new Set(Object.keys(readPractice().words));
      setReadIds(previous => previous.size === next.size && [...previous].every(id => next.has(id)) ? previous : next);
      setReady(true);
    };
    update();
    window.addEventListener('storage', update);
    window.addEventListener('focus', update);
    window.addEventListener(PRACTICE_UPDATED, update);
    return () => { window.removeEventListener('storage', update); window.removeEventListener('focus', update); window.removeEventListener(PRACTICE_UPDATED, update); };
  }, []);
  return useMemo(() => ({ words: readGameWords(words, episodeId, readIds), ready }), [words, episodeId, readIds, ready]);
}
