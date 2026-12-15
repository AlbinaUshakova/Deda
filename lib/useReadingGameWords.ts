'use client';

import { useEffect, useMemo, useState } from 'react';
import { readPractice } from './practiceStorage';
import { readGameWordsThroughLesson } from './readingSequence';

export function useReadingGameWords<T extends { ge: string; sourceEpisodeId?: string }>(words: T[], episodeId: string) {
  const [entry,setEntry]=useState<{episodeId:string;cursorId?:string}|null>(null);
  useEffect(() => {
    // Freeze the selected lesson on entry; other tabs apply on the next visit.
    const state=readPractice();
    setEntry({episodeId,cursorId:state.reading?.[episodeId]});
  }, [episodeId]);
  return useMemo(()=>({words:entry?.episodeId===episodeId ? readGameWordsThroughLesson(words,episodeId,entry.cursorId):[],ready:entry?.episodeId===episodeId}),[words,episodeId,entry]);
}
