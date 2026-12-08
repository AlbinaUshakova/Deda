'use client';

import Link from 'next/link';
import ExerciseHeader from '@/components/ExerciseHeader';
import { useEffect, useMemo } from 'react';
import BlocksGame from '@/components/BlocksGame';
import { trackEvent } from '@/lib/analytics';
import { useReadingGameWords } from '@/lib/useReadingGameWords';
import { orderReadingCards } from '@/lib/lessonCardOrder';
import { getEpisodesDataSync } from '@/lib/clientContentCache';

type Word = { ge: string; ru: string; audio?: string; sourceEpisodeId?: string };
type Card = { type: 'word' | 'phrase'; ge_text: string; ru_meaning: string; audio_url?: string; sourceEpisodeId?: string; topic?: string };
type Episode = { id: string; title: string; cards: Card[]; letters?:string[] };

export default function PlayClient({
  episodeId,
  bundled,
}: {
  episodeId: string;
  bundled: Episode | null;
}) {
  const title = bundled?.title || episodeId;
  const words = useMemo(() => {
    if (!bundled) return [];

    const cards = bundled.cards.filter(
      c => c.type === 'word' || c.type === 'phrase',
    );

    const letters=getEpisodesDataSync().lettersByEpisode;
    const ordered=orderReadingCards(cards,episodeId,{...letters,...(bundled.letters?{[episodeId]:bundled.letters}:{})});
    return ordered.map((c: Card) => ({
      ge: c.ge_text,
      ru: c.ru_meaning,
      audio: c.audio_url,
      sourceEpisodeId: c.sourceEpisodeId,
    })) satisfies Word[];
  }, [bundled,episodeId]);

  const choiceWords = useMemo(() => (bundled?.cards ?? [])
    .filter(card => card.type === 'word' || card.type === 'phrase')
    .map(card => ({ ge: card.ge_text, ru: card.ru_meaning })), [bundled]);

  const game = useReadingGameWords(words, episodeId);
  const hasWords = game.words.length > 0;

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
    <main className="app-exercise app-screen-fixed relative min-h-screen bg-transparent text-[var(--text-primary)]" data-reading-card-count={game.words.length}>
      <div className="app-exercise-inner mx-auto h-full w-full overflow-hidden px-3 sm:px-4 md:px-6 py-8 lg:pl-[124px]">
        <ExerciseHeader episodeId={episodeId} title={title} view="play" />

        <div className="relative z-50 w-full">
          {!game.ready ? <p className="learning-empty" role="status">Загружаем игру…</p> : hasWords ? (
            <BlocksGame
              words={game.words}
              choiceWords={choiceWords}
              episodeId={episodeId}
            />
          ) : (
            <div className="learning-empty">
              <h2>Сначала почитай карточки</h2>
              <p>В игре — только просмотренные слова.</p>
              <Link className="ui-button ui-button-primary" href="/study/all">Читать →</Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
