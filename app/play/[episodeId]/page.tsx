import type { Metadata } from 'next';
import { listRoutableEpisodeIds, loadEpisode } from '@/lib/content';
import { buildEpisodeMetadata } from '@/lib/seo';
import PlayClient from './PlayClient';

export async function generateStaticParams() {
  const episodeIds = await listRoutableEpisodeIds();
  return episodeIds.map(episodeId => ({ episodeId }));
}

export async function generateMetadata({
  params,
}: {
  params: { episodeId: string };
}): Promise<Metadata> {
  const ep = await loadEpisode(params.episodeId);
  return buildEpisodeMetadata(params.episodeId, ep?.title, 'play');
}

export default async function PlayPage({ params }: { params: { episodeId: string } }) {
  const ep = await loadEpisode(params.episodeId);
  return <PlayClient episodeId={params.episodeId} bundled={ep} />;
}
