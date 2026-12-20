import { MetadataRoute } from 'next'

const PRIVATE_PATHS = ['/dashboard/', '/api/']

// Search engines and AI search crawlers that should index the public site.
// A crawler named in its own group ignores the '*' group, so every group
// repeats the private paths.
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'Bravebot',
  'PerplexityBot',
  'Perplexity-User',
  'DuckAssistBot',
  'YouBot',
  'Google-Extended',
  'Applebot',
  'Applebot-Extended',
  'Amazonbot',
  'Bytespider',
  'cohere-ai',
  'Meta-ExternalAgent',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS },
      { userAgent: AI_CRAWLERS, allow: '/', disallow: PRIVATE_PATHS },
    ],
    sitemap: 'https://cogpite.com/sitemap.xml',
    host: 'https://cogpite.com',
  }
}
