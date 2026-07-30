import type { MetadataRoute } from 'next';
import { listEpisodes } from '@/lib/content';
import { getSiteUrl } from '@/lib/seo';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const siteUrl = getSiteUrl();
  const episodes = await listEpisodes();
  const lessonRoutes = episodes.flatMap(ep => {
    if (ep.id === 'favorites' || ep.id === 'all') {
      return [
        {
          url: `${siteUrl}/study/${ep.id}`,
          lastModified: now,
          changeFrequency: 'weekly' as const,
          priority: 0.8,
        },
      ];
    }

    return [
      {
        url: `${siteUrl}/study/${ep.id}`,
        lastModified: now,
        changeFrequency: 'weekly' as const,
        priority: 0.9,
      },
      {
        url: `${siteUrl}/play/${ep.id}`,
        lastModified: now,
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      },
      {
        url: `${siteUrl}/blocks/${ep.id}`,
        lastModified: now,
        changeFrequency: 'weekly' as const,
        priority: 0.6,
      },
    ];
  });

  return [
    {
      url: `${siteUrl}/`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${siteUrl}/lessons`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    ...lessonRoutes,
  ];
}
