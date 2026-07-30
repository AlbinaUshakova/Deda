'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import BlocksGame from '@/components/BlocksGame';

type Word = { ge: string; ru: string; audio?: string };
type Card = { type: 'word' | 'phrase'; ge_text: string; ru_meaning: string; audio_url?: string };
type Episode = { id: string; title: string; cards: Card[] };
export default function BlocksClient({
  episodeId,
  bundled,
}: {
  episodeId: string;
  bundled: Episode | null;
}) {
  const title = bundled?.title || episodeId;
  const words: Word[] = (bundled?.cards ?? [])
    .filter(c => c.type === 'word')
    .map(c => ({ ge: c.ge_text, ru: c.ru_meaning || '', audio: c.audio_url }));

  useEffect(() => {
    document.documentElement.classList.add('app-no-page-scroll');
    document.body.classList.add('app-no-page-scroll');
    return () => {
      document.documentElement.classList.remove('app-no-page-scroll');
      document.body.classList.remove('app-no-page-scroll');
    };
  }, []);

  return (
    <main className="app-screen-fixed relative overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h1 className="h1">Блоки (как в Quizlet) — {title || episodeId}</h1>
        <Link className="btn" href="/lessons">Главная</Link>
      </div>
      {bundled ? (
        <BlocksGame words={words} episodeId={episodeId} />
      ) : (
        <div className="text-neutral-400">Загрузка…</div>
      )}
    </main>
  );
}
