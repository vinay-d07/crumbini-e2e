import type { Metadata, Viewport } from 'next'
import { Figtree } from 'next/font/google'
import type { ReactNode } from 'react'
import '@crumbini/ui/styles/global.css'
import '@crumbini/ui/styles/extra.css'
import './admin.css'

const figtree = Figtree({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-figtree',
  display: 'swap',
})

export const metadata: Metadata = {
  title: { default: 'Kitchen admin', template: '%s · Kitchen admin' },
  robots: { index: false, follow: false },
}

export const viewport: Viewport = { themeColor: '#FCF7F3' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={figtree.variable}>
      <body>{children}</body>
    </html>
  )
}
