import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site'

export default async function robots(): Promise<MetadataRoute.Robots> {
  const url = await siteUrl()
  return {
    // Order tracking links are private to the customer, and the cart and checkout have nothing to index.
    rules: { userAgent: '*', allow: '/', disallow: ['/orders', '/cart', '/checkout'] },
    sitemap: `${url}/sitemap.xml`,
  }
}
