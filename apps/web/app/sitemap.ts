import type { MetadataRoute } from 'next'
import { connection } from 'next/server'
import { getProducts } from '@/lib/data'
import { siteUrl } from '@/lib/site'

/** Every public page and every product, built from the live menu on each request. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Built per request, so a product added in the admin is listed straight away.
  await connection()
  const url = await siteUrl()
  const pages: MetadataRoute.Sitemap = [
    { url, changeFrequency: 'daily', priority: 1 },
    { url: `${url}/menu`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${url}/hampers`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${url}/party-orders`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${url}/about`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${url}/contact`, changeFrequency: 'monthly', priority: 0.5 },
  ]
  // The pages above are still listed if the menu cannot be fetched.
  const products = await getProducts().catch(() => [])
  return [
    ...pages,
    ...products.map((p) => ({
      url: `${url}/product/${p.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
      ...(p.photo ? { images: [`${url}${p.photo}`] } : {}),
    })),
  ]
}
