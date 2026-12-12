import type { Metadata, Viewport } from 'next'
import { Figtree, Fraunces } from 'next/font/google'
import { connection } from 'next/server'
import type { ReactNode } from 'react'
import { BagBar } from '@/components/BagBar'
import { BagDrawer } from '@/components/BagDrawer'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { StoreClosedBanner } from '@/components/StoreClosedBanner'
import { StoreProvider } from '@/components/StoreProvider'
import { Support } from '@/components/Support'
import { Toast } from '@/components/Toast'
import { getMenu, getSettings } from '@/lib/data'
import { DEFAULT_IMAGE, JsonLd, SITE_DESCRIPTION, SITE_NAME, bakeryJsonLd, siteUrl } from '@/lib/site'
import type { CatalogItem } from '@/lib/types'
import { matcha } from './fonts.generated'
import '@crumbini/ui/styles/global.css'
import '@crumbini/ui/styles/layout.css'
import '@crumbini/ui/styles/home.css'
import '@crumbini/ui/styles/pages.css'
import '@crumbini/ui/styles/art.css'
import '@crumbini/ui/styles/extra.css'

const figtree = Figtree({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-figtree',
  display: 'swap',
})

// Only the homepage headline's first line uses the serif.
const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['600'],
  variable: '--font-serif',
  display: 'swap',
})

export async function generateMetadata(): Promise<Metadata> {
  const url = await siteUrl()
  const title = 'Ms. Crumbini Bakehouse · Life Happens, Eat Crumbs'
  return {
    metadataBase: new URL(url),
    title: { default: title, template: '%s · Ms. Crumbini' },
    description: SITE_DESCRIPTION,
    applicationName: SITE_NAME,
    keywords: [
      'bakery Bengaluru', 'cloud kitchen Bengaluru', 'cupcakes Bengaluru', 'cookies delivery Bengaluru',
      'eggless cakes Bengaluru', 'brownies', 'gift hampers', 'custom cakes', 'Ms. Crumbini',
    ],
    openGraph: {
      type: 'website', siteName: SITE_NAME, locale: 'en_IN', url: '/', title, description: SITE_DESCRIPTION, images: [DEFAULT_IMAGE],
    },
    twitter: { card: 'summary_large_image', title, description: SITE_DESCRIPTION, images: [DEFAULT_IMAGE.url] },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } } : {}),
  }
}

export const viewport: Viewport = { themeColor: '#FCF7F3' }

export default async function RootLayout({ children }: { children: ReactNode }) {
  // The menu changes whenever the kitchen edits it, so pages render per request.
  await connection()
  const [menu, settings] = await Promise.all([
    // The rest of the site stays up if the menu cannot be fetched.
    getMenu().catch((error: unknown) => {
      console.error('Could not fetch the menu:', error instanceof Error ? error.message : error)
      return null
    }),
    getSettings(),
  ])
  const url = await siteUrl()
  const catalog: CatalogItem[] = (menu?.products ?? []).map(
    ({ id, slug, name, price, options, art, tone, photo, inStock, postable, leadTimeDays }) =>
      ({ id, slug, name, price, options, art, tone, photo, inStock, postable, leadTimeDays }),
  )

  return (
    <html lang="en" className={`${figtree.variable} ${matcha.variable} ${fraunces.variable}`} data-scroll-behavior="smooth">
      <body>
        {/* Without JavaScript, nothing should stay hidden waiting to fade in. */}
        <noscript>
          <style>{'[data-reveal]{opacity:1!important;transform:none!important}'}</style>
        </noscript>
        <JsonLd data={bakeryJsonLd(url, settings)} />
        <a href="#main" className="skip-link">Skip to main content</a>
        <StoreProvider catalog={catalog} menuAvailable={menu !== null} settings={settings}>
          <StoreClosedBanner />
          <Header />
          <main id="main" tabIndex={-1}>{children}</main>
          <Footer settings={settings} />
          <BagBar />
          <Support contact={settings.contact} cities={settings.cities} />
          <BagDrawer />
          <Toast />
        </StoreProvider>
      </body>
    </html>
  )
}
