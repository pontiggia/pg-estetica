import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

// The landing is the only public page: booking and "Mis turnos" need a login
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE.url,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
  ];
}
