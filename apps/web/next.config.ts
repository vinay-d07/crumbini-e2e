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
  poweredByHeader: false,
  // Pages render per request. Sending titles with the page, not after it, means a
  // refresh never leaves the tab briefly untitled (checkout refreshes to reprice).
  htmlLimitedBots: /.*/,
  // Room for the payment screenshot, which the browser shrinks first.
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
}

export default config
