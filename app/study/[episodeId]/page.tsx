// app/study/[episodeId]/page.tsx
import StudyClient from './StudyClient';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { listRoutableEpisodeIds, loadEpisode } from '@/lib/content';
import { buildEpisodeMetadata } from '@/lib/seo';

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
  if(params.episodeId !== 'all') redirect('/study/all');
  return <StudyClient episodeId="all" bundled={await loadEpisode('all')} />;
}
