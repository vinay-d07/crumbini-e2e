'use client'

import { useSearchParams } from 'next/navigation'
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import {
  filterProducts, parseProductFilters, type EggFilter, type Product, type ProductFilters, type SortOrder,
} from '@crumbini/core'
import { EggDot, EmptyState, SearchIcon } from '@crumbini/ui'
import { ProductCard } from './ProductCard'

const EGG_CHOICES: { value: EggFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'egg', label: 'With egg' },
  { value: 'eggless', label: 'Eggless' },
]

function toSearch(filters: ProductFilters, q: string): string {
  const params = new URLSearchParams()
  if (filters.category) params.set('category', filters.category)
  if (q) params.set('q', q)
  if (filters.egg !== 'all') params.set('egg', filters.egg)
  if (filters.sort !== 'featured') params.set('sort', filters.sort)
  return params.toString()
}

/**
 * The whole menu is already on the page, so filtering happens right here, instantly.
 * The address bar follows along, so a filtered menu can still be shared and survives reload.
 */
export function MenuBrowser({ categories, products, initial }: {
  categories: { id: string; name: string }[]
  products: Product[]
  initial: ProductFilters
}) {
  const [filters, setFilters] = useState(initial)
  const [query, setQuery] = useState(initial.q ?? '')
  // Typing stays smooth on slow phones: the grid catches up a moment later.
  const typed = useDeferredValue(query.trim().slice(0, 80))
  const results = useMemo(
    () => filterProducts(products, { ...filters, q: typed || undefined }),
    [products, filters, typed],
  )

  const params = useSearchParams()
  /** What this component last put in the address bar. Anything else came from a link or the back button. */
  const written = useRef(params.toString())

  useEffect(() => {
    const now = params.toString()
    if (now === written.current) return
    written.current = now
    const next = parseProductFilters(Object.fromEntries(params), categories.map((c) => c.id))
    setFilters(next)
    setQuery(next.q ?? '')
  }, [params, categories])

  useEffect(() => {
    const search = toSearch(filters, typed)
    if (search === written.current) return
    // Searches wait until typing pauses; buttons update the address straight away.
    const timer = window.setTimeout(() => {
      written.current = search
      window.history.replaceState(null, '', search ? `/menu?${search}` : '/menu')
    }, typed === (filters.q ?? '') ? 0 : 400)
    return () => window.clearTimeout(timer)
  }, [filters, typed])

  const set = (change: Partial<ProductFilters>) => setFilters((f) => ({ ...f, ...change, q: typed || undefined }))
  const chips = [{ id: '', name: 'All treats' }, ...categories]
  const prefer = filters.egg === 'all' ? undefined : filters.egg

  return (
    <>
      <div className="menu-toolbar">
        <div className="menu-cats" role="group" aria-label="Categories">
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              className="chip"
              aria-pressed={(filters.category ?? '') === chip.id}
              onClick={() => set({ category: chip.id || undefined })}
            >
              {chip.name}
            </button>
          ))}
        </div>
        <form className="menu-filters" role="search" onSubmit={(e) => e.preventDefault()}>
          <div className="search-field">
            <SearchIcon size={20} />
            <label className="sr-only" htmlFor="menu-search">Search the menu</label>
            <input
              id="menu-search"
              className="input"
              type="search"
              placeholder="Search e.g. chocolate"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <fieldset className="egg-filter">
            <legend>Egg or eggless</legend>
            {EGG_CHOICES.map((choice) => (
              <label key={choice.value}>
                <input
                  type="radio"
                  name="egg"
                  value={choice.value}
                  checked={filters.egg === choice.value}
                  onChange={() => set({ egg: choice.value })}
                />
                <span>
                  {choice.value !== 'all' && <EggDot type={choice.value} />}
                  {choice.label}
                </span>
              </label>
            ))}
          </fieldset>
          <label className="sort-field">
            Sort
            <select
              className="select"
              value={filters.sort}
              onChange={(e) => set({ sort: e.target.value as SortOrder })}
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          </label>
        </form>
      </div>
      <h2 className="sr-only">Treats</h2>
      <p className="sr-only" role="status">{results.length} {results.length === 1 ? 'treat' : 'treats'} shown</p>
      {results.length > 0 ? (
        <div className="product-grid">
          {results.map((product) => <ProductCard key={product.id} product={product} prefer={prefer} />)}
        </div>
      ) : (
        <EmptyState
          art="grumpy"
          title="No crumbs match that"
          text="Try a different search or clear your filters. There's something sweet here for you."
        >
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setQuery('')
              setFilters({ egg: 'all', sort: 'featured' })
            }}
          >
            Clear filters
          </button>
        </EmptyState>
      )}
    </>
  )
}
