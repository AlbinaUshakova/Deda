'use client';

import { useEffect, useMemo, useState } from 'react';
import { readPractice } from './practiceStorage';
import { readGameWords } from './readingSequence';

export function useReadingGameWords<T extends { ge: string; sourceEpisodeId?: string }>(words: T[], episodeId: string) {
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // A party keeps the cards encountered before entering this game screen.
    // Reading in another tab is available on the next visit, not mid-party.
    setReadIds(new Set(Object.keys(readPractice().words)));
    setReady(true);
  }, [episodeId]);
  return useMemo(() => ({ words: readGameWords(words, episodeId, readIds), ready }), [words, episodeId, readIds, ready]);
}
