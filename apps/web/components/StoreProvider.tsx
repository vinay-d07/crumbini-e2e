'use client'

import { MotionConfig } from 'framer-motion'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { computeTotals, pricingFor, priceSelection, type StoreSettings } from '@crumbini/core'
import { useBagStore, useDraftStore } from '@/lib/stores'
import type { BagLine, CatalogItem } from '@/lib/types'

const StoreContext = createContext<{
  catalog: CatalogItem[]
  settings: StoreSettings
  hydrated: boolean
  /** False when the menu could not be fetched, so nothing is treated as removed. */
  menuAvailable: boolean
} | null>(null)

export function StoreProvider({ catalog, menuAvailable, settings, children }: {
  catalog: CatalogItem[]
  menuAvailable: boolean
  settings: StoreSettings
  children: ReactNode
}) {
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    void Promise.all([useBagStore.persist.rehydrate(), useDraftStore.persist.rehydrate()])
      .then(() => setHydrated(true))
    // Keep tabs in step: another tab changing the bag updates this one.
    const sync = (event: StorageEvent) => {
      if (event.key === 'crumbini-bag') void useBagStore.persist.rehydrate()
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const value = useMemo(
    () => ({ catalog, menuAvailable, settings, hydrated }),
    [catalog, menuAvailable, settings, hydrated],
  )

  return (
    <StoreContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </StoreContext.Provider>
  )
}

export function useStore() {
  const value = useContext(StoreContext)
  if (!value) throw new Error('useStore must be used inside <StoreProvider>')
  return value
}

export type PricedLine = BagLine & { product: CatalogItem; unitPrice: number; label: string }

/** The bag priced against today's catalogue. Empty until the browser copy has loaded. */
export function useBag() {
  const { catalog, settings, hydrated } = useStore()
  const stored = useBagStore((s) => s.lines)

  return useMemo(() => {
    const lines: PricedLine[] = []
    for (const line of hydrated ? stored : []) {
      // A product that has left the menu drops out of the bag view.
      const product = catalog.find((p) => p.id === line.productId)
      if (!product) continue
      const priced = priceSelection(product, line.selections)
      lines.push({ ...line, product, unitPrice: priced.unitPrice, label: priced.label })
    }
    const count = lines.reduce((sum, l) => sum + l.quantity, 0)
    const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0)
    // Delivery depends on the address, so the bag leaves it out; checkout adds it.
    const totals = computeTotals(subtotal, { ...pricingFor(settings, 'local'), deliveryFee: 0 })
    return { lines, count, subtotal, totals, hydrated }
  }, [stored, catalog, settings, hydrated])
}
