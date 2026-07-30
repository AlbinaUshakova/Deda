import type { Metadata } from 'next';
import { listRoutableEpisodeIds, loadEpisode } from '@/lib/content';
import { buildEpisodeMetadata } from '@/lib/seo';
import BlocksClient from './BlocksClient';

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
  return buildEpisodeMetadata(params.episodeId, ep?.title, 'blocks');
}

export default async function BlocksPage({ params }: { params: { episodeId: string } }) {
  const ep = await loadEpisode(params.episodeId);
  return <BlocksClient episodeId={params.episodeId} bundled={ep} />;
}
