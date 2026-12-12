import path from 'node:path'
import type { NextConfig } from 'next'

const root = path.join(import.meta.dirname, '../..')

// One .env file at the project root serves both apps. Hosts that set variables
// directly have no file, and values already set always take priority.
try {
  process.loadEnvFile(path.join(root, '.env'))
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
}

const config: NextConfig = {
  transpilePackages: ['@crumbini/core', '@crumbini/ui'],
  turbopack: { root },
  // The e2e runner builds into its own folder so it can run beside a normal dev server.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  poweredByHeader: false,
  // Pages render per request. Sending titles with the page, not after it, means a
  // refresh never leaves the tab briefly untitled (checkout refreshes to reprice).
  htmlLimitedBots: /.*/,
  // Room for the payment screenshot, which the browser shrinks first.
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  // A safe set only: a strict Content-Security-Policy would break the map tiles and uploaded photos.
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    }]
  },
}

export default config
