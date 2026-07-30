'use client';

import Link from 'next/link';
import type { Route } from 'next';
import { useEffect, useState, useMemo } from 'react';
import { loadProgressMap, getLocalProgress } from '@/lib/supabase';
import BlocksGame from '@/components/BlocksGame';
import { trackEvent } from '@/lib/analytics';
import { getEpisodesDataSync } from '@/lib/clientContentCache';
import { getNextLesson } from '@/lib/lessonFlow';

type Word = { ge: string; ru: string; audio?: string };
type Card = { type: 'word' | 'phrase'; ge_text: string; ru_meaning: string; audio_url?: string; topic?: string };
type Episode = { id: string; title: string; cards: Card[] };

function getEpisodeFallbackTitle(episodeId: string): string {
  const match = episodeId.match(/^ep(\d+)$/i);
  if (match) return `Урок ${match[1]}`;
  return episodeId;
}

export default function PlayClient({
  episodeId,
  bundled,
}: {
  episodeId: string;
  bundled: Episode | null;
}) {
  const [initialBest, setInitialBest] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;

    let localBest = 0;
    if (typeof window !== 'undefined') {
      const local = getLocalProgress();
      const row = local.find(r => r.episodeId === episodeId);
      if (row) localBest = row.best;
    }
    setInitialBest(localBest);

    loadProgressMap()
      .then(progressMap => {
        if (cancelled) return;
        const serverBest = progressMap[episodeId] ?? 0;
        if (serverBest > localBest) {
          setInitialBest(serverBest);
        }
      })
      .catch(e => {
        console.error('load progress for episode error', e);
      });

    return () => {
      cancelled = true;
    };
  }, [episodeId]);

  const title = bundled?.title || episodeId;
  const words = useMemo(() => {
    if (!bundled) return [];

    let topic: string | null = null;
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      topic = sp.get('topic');
    }

    let cards = bundled.cards.filter(
      c => c.type === 'word' || c.type === 'phrase',
    );

    if (topic) {
      const filtered = cards.filter(c => c.topic === topic);
      if (filtered.length > 0) {
        cards = filtered;
      }
    }

    return cards.map((c: Card) => ({
      ge: c.ge_text,
      ru: c.ru_meaning,
      audio: c.audio_url,
    })) satisfies Word[];
  }, [bundled]);

  const hasWords = words.length > 0;
  const studyHref = `/study/${episodeId}` as Route;
  const nextLesson = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return getNextLesson(episodeId, getEpisodesDataSync().episodes);
  }, [episodeId]);
  const nextStudyHref = nextLesson ? (`/study/${nextLesson.id}` as Route) : null;

  useEffect(() => {
    document.documentElement.classList.add('app-no-page-scroll');
    document.body.classList.add('app-no-page-scroll');
    return () => {
      document.documentElement.classList.remove('app-no-page-scroll');
      document.body.classList.remove('app-no-page-scroll');
    };
  }, []);

  useEffect(() => {
    trackEvent('open_play', {
      episode_id: episodeId,
      words_total: words.length,
    });
  }, [episodeId, words.length]);

  return (
    <main className="app-screen-fixed relative min-h-screen bg-transparent text-[var(--text-primary)]">
      <div className="mx-auto h-full w-full overflow-hidden px-3 sm:px-4 md:px-6 py-8 lg:pl-[124px]">
        <div className="relative z-30 mb-2 mx-auto w-full max-w-[980px]">
          <div className="relative flex min-h-[52px] items-center justify-end">
            <div className="topButtons ml-auto flex flex-wrap justify-end gap-2 lg:pr-[112px]">
            <Link
              className="play-tab--secondary inline-flex items-center justify-center rounded-full border border-slate-300 bg-transparent px-[clamp(14px,1.6vw,18px)] py-[clamp(6px,1vw,8px)] text-[clamp(11px,1.15vw,13px)] font-medium text-[var(--text-secondary)] shadow-sm transition-all duration-200 hover:border-slate-400 hover:bg-white/70 hover:text-[var(--text-primary)]"
              style={{ fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' }}
              href="/lessons"
            >
              Главная
            </Link>
            <Link
              className="play-tab--secondary inline-flex items-center justify-center rounded-full border border-slate-300 bg-transparent px-[clamp(14px,1.6vw,18px)] py-[clamp(6px,1vw,8px)] text-[clamp(11px,1.15vw,13px)] font-medium text-[var(--text-secondary)] shadow-sm transition-all duration-200 hover:border-slate-400 hover:bg-white/70 hover:text-[var(--text-primary)]"
              style={{ fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' }}
              href={studyHref}
            >
              Карточки
            </Link>
            </div>
          </div>
        </div>

        <div className="relative z-50 w-full">
          {hasWords ? (
            <BlocksGame
              words={words}
              episodeId={episodeId}
              initialBest={initialBest}
              nextStudyHref={nextStudyHref}
              nextStudyLabel={nextLesson ? `Урок ${nextLesson.lessonNumber ?? ''}`.trim() : undefined}
            />
          ) : (
            <div className="text-neutral-400 mt-8">
              В этом эпизоде пока нет слов для игры.
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
