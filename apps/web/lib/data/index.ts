// The storefront's data layer. Pages read the menu and settings only through here.
import 'server-only'
import { connection } from 'next/server'
import { cache } from 'react'
import { storeSettings, type Category, type Product, type StoreSettings } from '@crumbini/core'
import { adminJson } from '@/lib/api'

/** Fetched once per request, so the kitchen's changes show on the next page view. */
export const getMenu = cache(() => adminJson<{ categories: Category[]; products: Product[] }>('/catalog'))

export async function getCategories(): Promise<Category[]> {
  return (await getMenu()).categories
}

export async function getProducts(): Promise<Product[]> {
  return (await getMenu()).products
}

export async function getProduct(slug: string): Promise<Product | null> {
  return (await getProducts()).find((p) => p.slug === slug) ?? null
}

/** The built-in defaults, as changed in the admin app. The shop stays up if the admin cannot be reached. */
export const getSettings = cache(async (): Promise<StoreSettings> => {
  // Settings change whenever the owner edits them, so this is never built ahead of time.
  await connection()
  try {
    return await adminJson<StoreSettings>('/config')
  } catch (error) {
    console.error('Could not fetch the settings:', error instanceof Error ? error.message : error)
    return storeSettings
  }
})
