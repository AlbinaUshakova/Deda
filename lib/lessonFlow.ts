import type { EpisodesListItem } from '@/lib/clientContentCache';

type NextLessonResult = {
  id: string;
  lessonNumber: number | null;
  title: string;
} | null;

function getRegularEpisodes(episodes: EpisodesListItem[]) {
  return episodes.filter(ep => /^ep\d+$/i.test(ep.id));
}

export function getNextLesson(
  episodeId: string,
  episodes: EpisodesListItem[],
): NextLessonResult {
  const regularEpisodes = getRegularEpisodes(episodes);
  const currentIndex = regularEpisodes.findIndex(ep => ep.id === episodeId);

  if (currentIndex < 0) return null;

  const nextEpisode = regularEpisodes[currentIndex + 1];
  if (!nextEpisode) return null;

  return {
    id: nextEpisode.id,
    lessonNumber: currentIndex + 2,
    title: nextEpisode.title,
  };
}
