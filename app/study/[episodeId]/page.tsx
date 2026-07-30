// app/study/[episodeId]/page.tsx
import type { Metadata } from 'next';
import { listRoutableEpisodeIds, loadEpisode } from '@/lib/content';
import { buildEpisodeMetadata } from '@/lib/seo';
import StudyClient from './StudyClient';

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
  return buildEpisodeMetadata(params.episodeId, ep?.title, 'study');
}

export default async function Page({ params }: { params: { episodeId: string } }) {
  const ep = await loadEpisode(params.episodeId);
  return <StudyClient episodeId={params.episodeId} bundled={ep} />;
}
