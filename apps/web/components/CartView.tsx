'use client'

import Link from 'next/link'
import { EmptyState, OrderTotals } from '@crumbini/ui'
import { BagLines } from './BagLines'
import { BagNotices } from './BagNotices'
import { MenuUnavailable } from './MenuUnavailable'
import { Skeleton } from './Skeleton'
import { useBag, useStore } from './StoreProvider'

export function CartView() {
  const { settings, menuAvailable } = useStore()
  const { lines, totals, hydrated } = useBag()

  if (!hydrated) return <Skeleton rows={3} label="Loading your bag" />

  if (!menuAvailable) return <MenuUnavailable />

  if (lines.length === 0) {
    return (
      <>
        <BagNotices />
        <EmptyState art="grumpy" title="Your box is empty" text="Nothing in here yet. Our fan faves are a great place to start.">
          <Link href="/menu" className="btn btn-primary">Browse the menu</Link>
        </EmptyState>
      </>
    )
  }

  return (
    <>
    <BagNotices />
    <div className="split">
      <div className="card"><BagLines lines={lines} /></div>
      <aside className="card summary" aria-labelledby="summary-title">
        <h2 id="summary-title" className="summary-title">Order summary</h2>
        <OrderTotals totals={totals} settings={settings} deliveryText="Added at checkout" />
        {settings.storeClosed.closed
          ? <p className="notice" role="status">{settings.storeClosed.message}</p>
          : <Link href="/checkout" className="btn btn-primary btn-block">Go to checkout</Link>}
        <Link href="/menu" className="btn btn-block">Keep shopping</Link>
      </aside>
    </div>
    </>
  )
}
