import type { Metadata } from 'next';
import { loadEpisode } from '@/lib/content';
import { orderLessonCardsByLetterProgression } from '@/lib/lessonCardOrder';
import type { PracticeCard } from '@/lib/practice';
import { geTextToHint } from '@/lib/transliteration';
import ReadingStep from './ReadingStep';

export const metadata: Metadata = {
  title: 'Практика грузинского чтения на сегодня | Deda',
  description: 'От букв к словам: короткое занятие с разбором букв и проверкой чтения без подсказки.',
  alternates: { canonical: '/practice' },
};

export default async function PracticePage({ searchParams }: { searchParams: { lesson?: string } }) {
  const episodes = await Promise.all(Array.from({ length: 9 }, (_, i) => loadEpisode(`ep${i + 1}`)));
  const cards: PracticeCard[] = [];
  for (const episode of episodes) {
    if (!episode) continue;
    const seen = new Set<string>();
    const ordered = orderLessonCardsByLetterProgression(episode.cards.filter(card => card.type === 'word'), episode.letters);
    for (const card of ordered) {
      if (seen.has(card.ge_text) || !card.ge_text.trim() || !card.ru_meaning.trim()) continue;
      seen.add(card.ge_text);
      cards.push({ id: `${episode.id}:${card.ge_text}`, episodeId: episode.id, ge: card.ge_text, reading: geTextToHint(card.ge_text, 'ru'), meaning: card.ru_meaning });
    }
  }
  const lessons = episodes.filter(episode => episode !== null).map(episode => ({ id: episode.id, title: episode.title, letters: episode.letters ?? [] }));
  return <ReadingStep cards={cards} lessons={lessons} requestedLessonId={lessons.some(lesson => lesson.id === searchParams.lesson) ? searchParams.lesson : undefined} />;
}
