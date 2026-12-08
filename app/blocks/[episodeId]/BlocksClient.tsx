'use client';

import Link from 'next/link';
import { useEffect, useMemo } from 'react';
import BlocksGame from '@/components/BlocksGame';
import ExerciseHeader from '@/components/ExerciseHeader';
import { useFavoriteGameWords } from '@/lib/useFavoriteGameWords';

type Word = { ge: string; ru: string; audio?: string; sourceEpisodeId?: string };
type Card = { type: 'word' | 'phrase'; ge_text: string; ru_meaning: string; audio_url?: string; sourceEpisodeId?: string };
type Episode = { id: string; title: string; cards: Card[] };
export default function BlocksClient({
  episodeId,
  bundled,
}: {
  episodeId: string;
  bundled: Episode | null;
}) {
  const title = bundled?.title || episodeId;
  const words: Word[] = useMemo(() => (bundled?.cards ?? [])
    .filter(c => c.type === 'word')
    .map(c => ({ ge: c.ge_text, ru: c.ru_meaning || '', audio: c.audio_url, sourceEpisodeId: c.sourceEpisodeId })), [bundled]);
  const game = useFavoriteGameWords(words, episodeId);

  useEffect(() => {
    document.documentElement.classList.add('app-no-page-scroll');
    document.body.classList.add('app-no-page-scroll');
    return () => {
      document.documentElement.classList.remove('app-no-page-scroll');
      document.body.classList.remove('app-no-page-scroll');
    };
  }, []);

  return (
    <main className="app-exercise app-screen-fixed relative overflow-hidden"><div className="app-exercise-inner">
      <ExerciseHeader episodeId={episodeId} title={title} view="play" />
      {!game.ready ? <p role="status">Загружаем игру…</p> : bundled && game.words.length > 0 ? (
        <BlocksGame words={game.words} choiceWords={words} episodeId={episodeId} />
      ) : (
        <div className="learning-empty"><h2>Пока нет карточек для игры.</h2><p>Добавь карточки в избранное или выбери урок.</p><Link className="ui-button ui-button-primary" href="/lessons">Выбрать урок →</Link></div>
      )}
    </div></main>
  );
}
