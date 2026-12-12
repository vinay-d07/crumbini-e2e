import { canBeEggless, canHaveEgg } from './egg'
import type { Product } from './types'

export type SortOrder = 'featured' | 'price-asc' | 'price-desc'

/** "all" shows everything; the others keep products that can be had that way. */
export type EggFilter = 'all' | 'egg' | 'eggless'

export interface ProductFilters {
  category?: string
  q?: string
  egg: EggFilter
  sort: SortOrder
}

type Params = Record<string, string | string[] | undefined>

/** Reads the menu filters from URL parameters, ignoring anything unrecognised. */
export function parseProductFilters(params: Params, categoryIds: readonly string[]): ProductFilters {
  const one = (key: string) => {
    const value = params[key]
    return Array.isArray(value) ? value[0] : value
  }
  const category = one('category')
  const sort = one('sort')
  const egg = one('egg')
  return {
    category: category && categoryIds.includes(category) ? category : undefined,
    q: one('q')?.slice(0, 80) || undefined,
    // "eggless=1" is the older link, still used by the footer and shared links.
    egg: egg === 'egg' || egg === 'eggless' ? egg : one('eggless') === '1' ? 'eggless' : 'all',
    sort: sort === 'price-asc' || sort === 'price-desc' ? sort : 'featured',
  }
}

/** "featured" keeps the catalogue's own order. */
export function filterProducts(products: readonly Product[], filters: Partial<ProductFilters>): Product[] {
  const words = (filters.q ?? '').toLowerCase().split(/\s+/).filter(Boolean)
  const result = products.filter((p) => {
    if (filters.category && p.category !== filters.category) return false
    if (filters.egg === 'eggless' && !canBeEggless(p)) return false
    if (filters.egg === 'egg' && !canHaveEgg(p)) return false
    const text = `${p.name} ${p.shortDescription} ${p.description} ${p.category} ${p.tags.join(' ')}`.toLowerCase()
    return words.every((w) => text.includes(w))
  })
  if (filters.sort === 'price-asc') result.sort((a, b) => a.price - b.price)
  if (filters.sort === 'price-desc') result.sort((a, b) => b.price - a.price)
  return result
}

/** Bestsellers first, otherwise catalogue order. */
export function favouritesFirst(products: readonly Product[], limit = 8): Product[] {
  return [...products]
    .sort((a, b) => Number(b.isBestseller ?? false) - Number(a.isBestseller ?? false))
    .slice(0, limit)
}

/** Others from the same category, then bestsellers. */
export function relatedProducts(product: Product, products: readonly Product[], limit = 6): Product[] {
  const others = products.filter((p) => p.id !== product.id)
  const same = others.filter((p) => p.category === product.category)
  const best = others.filter((p) => p.isBestseller && p.category !== product.category)
  return [...same, ...best].slice(0, limit)
}
