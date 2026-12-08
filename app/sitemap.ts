import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  return ['', '/play/all'].map(path => ({ url: `${siteUrl}${path || '/'}`, lastModified: new Date(), changeFrequency: 'weekly', priority: path ? 0.8 : 1 }));
}
