import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Ms. Crumbini Bakehouse',
    short_name: 'Ms. Crumbini',
    description: 'Cupcakes, cookies, cakes and gift hampers, baked to order in Bengaluru.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FCF7F3',
    theme_color: '#FCF7F3',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
