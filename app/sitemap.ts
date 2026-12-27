import type { MetadataRoute } from 'next';
import { readDb } from '../server/db.ts';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.APP_URL || 'https://simplify.dev').replace(/\/+$/, '');
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${baseUrl}/work`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/services`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
  ];

  try {
    const db = await readDb();
    const projectRoutes: MetadataRoute.Sitemap = db.projects
      .filter((p) => p.status === 'published')
      .map((p) => ({
        url: `${baseUrl}/work/${p.slug}`,
        lastModified: new Date(p.updatedAt || now),
        changeFrequency: 'monthly' as const,
        priority: 0.8,
      }));
    return [...staticRoutes, ...projectRoutes];
  } catch {
    return staticRoutes;
  }
}
