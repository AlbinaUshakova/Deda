'use client';

import { useEffect, useMemo } from 'react';
import ExerciseHeader from '@/components/ExerciseHeader';
import FlashcardDeck from '@/components/FlashcardDeck';
import { orderReadingCards } from '@/lib/lessonCardOrder';
import { trackEvent } from '@/lib/analytics';
import { getEpisodesDataSync } from '@/lib/clientContentCache';

type Card = { type: string; ge_text: string; ru_meaning: string; sourceEpisodeId?: string };
type Episode = { title: string; letters?: string[]; cards: Card[] };

export default function StudyClient({ episodeId, bundled }: { episodeId: string; bundled: Episode | null }) {
  const words = useMemo(() => {
    if (!bundled) return [];
    const letters = getEpisodesDataSync().lettersByEpisode;
    return orderReadingCards(bundled.cards.filter(card => card.type === 'word' || card.type === 'phrase' || card.type === 'letter'), episodeId, { ...letters, ...(bundled.letters ? { [episodeId]: bundled.letters } : {}) });
  }, [bundled, episodeId]);

  useEffect(() => {
    document.documentElement.classList.add('app-no-page-scroll');
    document.body.classList.add('app-no-page-scroll');
    return () => { document.documentElement.classList.remove('app-no-page-scroll'); document.body.classList.remove('app-no-page-scroll'); };
  }, []);
  useEffect(() => { trackEvent('open_study', { episode_id: episodeId, cards_total: words.length }); }, [episodeId, words.length]);

  return <main className="app-exercise study-card-screen app-screen-fixed min-h-screen bg-transparent text-[var(--text-primary)]"><div className="app-exercise-inner mx-auto h-full w-full overflow-x-hidden overflow-y-auto px-[clamp(14px,3.6vw,48px)] py-[clamp(16px,2.6vh,32px)] lg:pl-[124px]">
    <ExerciseHeader episodeId={episodeId} title={bundled?.title ?? 'Чтение'} view="study" />
    <FlashcardDeck cards={words} episodeId={episodeId} />
  </div></main>;
}
