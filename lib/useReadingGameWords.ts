'use client';

import { useEffect, useMemo, useState } from 'react';
import { readPractice } from './practiceStorage';
import { readGameWordsAtEntry } from './readingSequence';

export function useReadingGameWords<T extends { ge: string; sourceEpisodeId?: string }>(words: T[], episodeId: string) {
  const [entry,setEntry]=useState<{episodeId:string;readIds:Set<string>;cursorId?:string}|null>(null);
  useEffect(() => {
    // A party keeps the cards encountered before entering this game screen.
    // Reading in another tab is available on the next visit, not mid-party.
    const state=readPractice();
    setEntry({episodeId,readIds:new Set(Object.keys(state.words)),cursorId:state.reading?.[episodeId]});
  }, [episodeId]);
  return useMemo(()=>({words:entry?.episodeId===episodeId ? readGameWordsAtEntry(words,episodeId,entry.readIds,entry.cursorId):[],ready:entry?.episodeId===episodeId}),[words,episodeId,entry]);
}
