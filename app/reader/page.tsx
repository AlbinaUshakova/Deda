import type { Metadata } from 'next';
import { loadEpisode } from '@/lib/content';
import ReadingReader from '@/components/ReadingReader';

export const metadata: Metadata = {
  title: 'Читалка: короткие тексты по-грузински | Deda',
  description: 'Читай короткие тексты из материала уроков. Незнакомые грузинские буквы подсвечены и доступны со звуком.',
  alternates: { canonical: '/reader' },
};

export default async function ReaderPage({ searchParams }: { searchParams: { lesson?: string } }) {
  const episodes = await Promise.all(Array.from({ length: 9 }, (_, index) => loadEpisode(`ep${index + 1}`)));
  const lessons = episodes.filter(episode => episode !== null).map(episode => ({
    id: episode.id,
    title: episode.title,
    letters: episode.letters ?? [],
    cards: episode.cards.filter(card => card.type === 'word').map(card => ({ ge: card.ge_text, meaning: card.ru_meaning })),
  }));
  return <ReadingReader lessons={lessons} requestedLessonId={searchParams.lesson} />;
}
