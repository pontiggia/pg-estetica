import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

// Pages behind a login have nothing for a search engine
const PRIVATE = ['/admin', '/api/', '/auth/', '/mis-turnos', '/reservar'];

// Assistants and AI search engines, named so the intent is explicit: they
// may read the public pages and quote them when someone asks for a
// recommendation.
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'Amazonbot',
  'meta-externalagent',
  'CCBot',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE },
      { userAgent: AI_CRAWLERS, allow: '/', disallow: PRIVATE },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
