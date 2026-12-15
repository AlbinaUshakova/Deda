'use client';

import Link from 'next/link';
import { useEffect, useMemo } from 'react';
import BlocksGame from '@/components/BlocksGame';
import ExerciseHeader from '@/components/ExerciseHeader';
import { useReadingGameWords } from '@/lib/useReadingGameWords';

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
  const game = useReadingGameWords(words, episodeId);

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
        <div className="learning-empty"><h2>Сначала почитай карточки</h2><p>Выбери урок на ползунке карточек.</p><Link className="ui-button ui-button-primary" href="/study/all">Читать →</Link></div>
      )}
    </div></main>
  );
}
