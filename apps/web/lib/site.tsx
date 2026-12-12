// The shop's public address and the details search engines and link previews read.
import 'server-only'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import type { Product, StoreSettings } from '@crumbini/core'

export const SITE_NAME = 'Ms. Crumbini Bakehouse'
export const SITE_DESCRIPTION =
  'Ms. Crumbini is a Bengaluru cloud kitchen baking cupcakes, cookies, cakes, brownies and gift hampers to order. Delivered across Bengaluru, and by post across India. Life happens. Eat crumbs.'
/** Shown when a page has no picture of its own, such as a shared link to the menu. */
export const DEFAULT_IMAGE = { url: '/og.png', width: 1200, height: 630, alt: 'Ms. Crumbini Bakehouse: Life happens. Eat crumbs.' }

/**
 * The address search engines should use, such as https://yourdomain.in.
 * Set SITE_URL in production, so a visit through workers.dev never becomes the main address.
 * Without it, the address the visitor used is taken, which is right for local testing.
 */
export async function siteUrl(): Promise<string> {
  const set = process.env.SITE_URL?.trim().replace(/\/$/, '')
  if (set) return set
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000'
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
  return `${proto}://${host}`
}

/**
 * Title, description, main address and link preview for one page.
 * Paths are relative: the layout's metadataBase turns them into full addresses.
 */
export function pageMeta(
  { title, description, path, image, index = true }:
  { title: string; description: string; path: string; image?: { url: string; alt: string }; index?: boolean },
): Metadata {
  const images = image ? [image] : [DEFAULT_IMAGE]
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website', siteName: SITE_NAME, locale: 'en_IN', url: path, title: `${title} · Ms. Crumbini`, description, images,
    },
    twitter: { card: 'summary_large_image', title: `${title} · Ms. Crumbini`, description, images: images.map((i) => i.url) },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  }
}

const rupees = (paise: number) => (paise / 100).toFixed(2)

/** The bakery itself: name, contact, where it is and where it delivers. */
export function bakeryJsonLd(url: string, settings: StoreSettings) {
  const { contact, shop } = settings
  return {
    '@context': 'https://schema.org',
    '@type': 'Bakery',
    '@id': `${url}/#bakery`,
    name: SITE_NAME,
    alternateName: 'Ms. Crumbini',
    description: SITE_DESCRIPTION,
    url,
    logo: `${url}/email-logo.png`,
    image: `${url}${DEFAULT_IMAGE.url}`,
    slogan: 'Life happens. Eat crumbs.',
    servesCuisine: 'Desserts',
    priceRange: '₹₹',
    currenciesAccepted: 'INR',
    paymentAccepted: 'UPI',
    ...(contact.phone ? { telephone: contact.phone } : {}),
    ...(contact.email ? { email: contact.email } : {}),
    ...(shop.address ? {
      address: { '@type': 'PostalAddress', streetAddress: shop.address, addressLocality: 'Bengaluru', addressRegion: 'Karnataka', addressCountry: 'IN' },
    } : {}),
    geo: { '@type': 'GeoCoordinates', latitude: shop.lat, longitude: shop.lng },
    areaServed: [{ '@type': 'City', name: 'Bengaluru' }, { '@type': 'Country', name: 'India' }],
    ...(contact.instagram ? { sameAs: [`https://www.instagram.com/${contact.instagram}`] } : {}),
  }
}

/** One product with its price and whether it can be ordered today. */
export function productJsonLd(url: string, product: Product) {
  const page = `${url}/product/${product.slug}`
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || product.shortDescription,
    image: [product.photo ? `${url}${product.photo}` : `${url}${DEFAULT_IMAGE.url}`],
    url: page,
    sku: product.id,
    brand: { '@type': 'Brand', name: SITE_NAME },
    ...(product.hamper ? { category: 'Gift hamper' } : {}),
    offers: {
      '@type': 'Offer',
      url: page,
      price: rupees(product.price),
      priceCurrency: 'INR',
      availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': `${url}/#bakery` },
    },
  }
}

export function breadcrumbJsonLd(url: string, trail: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((step, i) => ({
      '@type': 'ListItem', position: i + 1, name: step.name, item: `${url}${step.path}`,
    })),
  }
}

/** Structured data, written so text from the admin can never close the script tag early. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger -- JSON, with "<" escaped below
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}
