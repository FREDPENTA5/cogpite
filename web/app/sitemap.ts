import { MetadataRoute } from 'next'

// List only pages that exist. Search Console flags every sitemap URL that
// returns 404, so add a page here in the same change that creates it.
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://cogpite.com'

  return [
    {
      url: `${baseUrl}/`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/signup`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
  ]
}
