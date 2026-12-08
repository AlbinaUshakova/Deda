'use client';

import Link from 'next/link';
import ExerciseHeader from '@/components/ExerciseHeader';
import type { Route } from 'next';
import { useEffect, useState, useMemo } from 'react';
import { loadProgressMap, getLocalProgress } from '@/lib/supabase';
import BlocksGame from '@/components/BlocksGame';
import { trackEvent } from '@/lib/analytics';
import { getEpisodesDataSync } from '@/lib/clientContentCache';
import { getNextLesson } from '@/lib/lessonFlow';
import { useFavoriteGameWords } from '@/lib/useFavoriteGameWords';

type Word = { ge: string; ru: string; audio?: string; sourceEpisodeId?: string };
type Card = { type: 'word' | 'phrase'; ge_text: string; ru_meaning: string; audio_url?: string; sourceEpisodeId?: string; topic?: string };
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
      sourceEpisodeId: c.sourceEpisodeId,
    })) satisfies Word[];
  }, [bundled]);

  const choiceWords = useMemo(() => (bundled?.cards ?? [])
    .filter(card => card.type === 'word' || card.type === 'phrase')
    .map(card => ({ ge: card.ge_text, ru: card.ru_meaning })), [bundled]);

  const game = useFavoriteGameWords(words, episodeId);
  const hasWords = game.words.length > 0;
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
    <main className="app-exercise app-screen-fixed relative min-h-screen bg-transparent text-[var(--text-primary)]">
      <div className="app-exercise-inner mx-auto h-full w-full overflow-hidden px-3 sm:px-4 md:px-6 py-8 lg:pl-[124px]">
        <ExerciseHeader episodeId={episodeId} title={title} view="play" />

        <div className="relative z-50 w-full">
          {!game.ready ? <p className="learning-empty" role="status">Загружаем игру…</p> : hasWords ? (
            <BlocksGame
              words={game.words}
              choiceWords={choiceWords}
              episodeId={episodeId}
              initialBest={initialBest}
              nextStudyHref={nextStudyHref}
              nextStudyLabel={nextLesson ? `Урок ${nextLesson.lessonNumber ?? ''}`.trim() : undefined}
            />
          ) : (
            <div className="learning-empty">
              <h1>{episodeId === 'favorites' ? 'В избранном пока нет карточек.' : 'В этом наборе пока нет карточек для игры.'}</h1>
              <p>Отметь звёздочкой карточки урока, которые хочешь повторить.</p>
              <Link className="ui-button ui-button-primary" href="/lessons">Выбрать урок →</Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
