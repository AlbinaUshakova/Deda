'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ExerciseHeader from '@/components/ExerciseHeader';
import type { Route } from 'next';
import FlashcardDeck from '@/components/FlashcardDeck';
import { orderLessonCardsByLetterProgression } from '@/lib/lessonCardOrder';
import { trackEvent } from '@/lib/analytics';
import { getEpisodesDataSync } from '@/lib/clientContentCache';
import { getNextLesson } from '@/lib/lessonFlow';

export default function StudyClient({
  episodeId,
  bundled,
}: {
  episodeId: string;
  bundled: any;
}) {
  const normalizeGeorgianText = (text: string) =>
    /[\u10D0-\u10FF]/.test(text) ? text.replace(/и/g, 'ი').replace(/И/g, 'ი') : text;

  // достаем данные эпизода
  let ep = bundled;
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem('deda_content_json');
      if (raw) {
        const parsed = JSON.parse(raw);
        const found = parsed.episodes.find((e: any) => e.id === episodeId);
        if (found) {
          const cachedEpisode = {
            ...found,
            cards: found.cards.map((c: any) => ({
              ...c,
              ge_text: normalizeGeorgianText(c.ge_text),
            })),
          };
          // Не даём устаревшему кэшу затирать свежий bundled контент.
          if (!ep || (cachedEpisode.cards?.length ?? 0) >= (ep.cards?.length ?? 0)) {
            ep = cachedEpisode;
          }
        }
      }
    } catch { }
  }

  if (!ep) return <div className="p-6">Эпизод не найден</div>;

  const words = useMemo(
    () =>
      orderLessonCardsByLetterProgression(
        ep.cards.filter((c: any) => c.type === 'word' || c.type === 'letter'),
        ep.letters,
      ),
    [ep],
  );

  const hasWords = words.length > 0;
  const nextLesson = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return getNextLesson(episodeId, getEpisodesDataSync().episodes);
  }, [episodeId]);
  const nextStudyHref = nextLesson ? (`/study/${nextLesson.id}` as Route) : null;

  // выбранная тема для кнопки "Играть"
  const [topicForPlay, setTopicForPlay] = useState<string | null>(null);

  const playHref: Route =
    topicForPlay && hasWords
      ? (`/play/${episodeId}?topic=${encodeURIComponent(topicForPlay)}` as Route)
      : (`/play/${episodeId}` as Route);

  useEffect(() => {
    document.documentElement.classList.add('app-no-page-scroll');
    document.body.classList.add('app-no-page-scroll');
    return () => {
      document.documentElement.classList.remove('app-no-page-scroll');
      document.body.classList.remove('app-no-page-scroll');
    };
  }, []);

  useEffect(() => {
    trackEvent('open_study', {
      episode_id: episodeId,
      cards_total: words.length,
    });
  }, [episodeId, words.length]);

  return (
    <main className="app-exercise study-card-screen app-screen-fixed min-h-screen bg-transparent text-[var(--text-primary)]">
      <div className="app-exercise-inner mx-auto h-full w-full overflow-hidden px-[clamp(14px,3.6vw,48px)] py-[clamp(16px,2.6vh,32px)] lg:pl-[124px]">
        <ExerciseHeader episodeId={episodeId} title={ep.title || episodeId} view="study" playHref={playHref} />

        {hasWords ? (
          <div className="relative z-0 mt-[clamp(2px,0.8vh,10px)]">
            <FlashcardDeck
              cards={words}
              lessonTitle={ep.title || episodeId}
              episodeId={episodeId}
              onTopicChange={setTopicForPlay}
              playHref={playHref}
              nextStudyHref={nextStudyHref}
              nextStudyLabel={nextLesson ? `Урок ${nextLesson.lessonNumber ?? ''}`.trim() : undefined}
            />
          </div>
        ) : (
          <div className="text-neutral-400 mt-8">
            В этом эпизоде пока нет слов для карточек.
          </div>
        )}
      </div>
    </main>
  );
}
