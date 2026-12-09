import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  // Order tracking links are private to the customer, and the cart and checkout have nothing to index.
  return { rules: { userAgent: '*', allow: '/', disallow: ['/orders', '/cart', '/checkout'] } }
}
