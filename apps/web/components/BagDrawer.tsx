'use client'

import { AnimatePresence, motion } from 'framer-motion'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { CloseIcon, EmptyState, OrderTotals } from '@crumbini/ui'
import { useUiStore } from '@/lib/stores'
import { useDialog } from '@/lib/use-dialog'
import { BagLines } from './BagLines'
import { MenuUnavailable } from './MenuUnavailable'
import { useBag, useStore } from './StoreProvider'

const slide = { duration: 0.3, ease: [0.16, 1, 0.3, 1] as const }

export function BagDrawer() {
  const open = useUiStore((s) => s.drawerOpen)
  const close = useUiStore((s) => s.closeDrawer)
  const pathname = usePathname()
  const previousPath = useRef(pathname)

  // Close once the page underneath changes, including with the browser's back button.
  useEffect(() => {
    if (previousPath.current !== pathname) close()
    previousPath.current = pathname
  }, [pathname, close])

  return <AnimatePresence>{open && <DrawerPanel />}</AnimatePresence>
}

function DrawerPanel() {
  const close = useUiStore((s) => s.closeDrawer)
  const { settings, menuAvailable } = useStore()
  const { lines, totals } = useBag()
  const panel = useDialog<HTMLDivElement>(close)

  return (
    <>
      <motion.div
        className="drawer-scrim"
        onClick={close}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={slide}
      />
      <motion.div
        ref={panel}
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        tabIndex={-1}
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={slide}
      >
        <div className="drawer-head">
          <h2 id="drawer-title">Your bag</h2>
          <button type="button" className="icon-btn" onClick={close} aria-label="Close your bag" data-autofocus>
            <CloseIcon />
          </button>
        </div>

        {!menuAvailable ? (
          <div className="drawer-empty"><MenuUnavailable /></div>
        ) : lines.length === 0 ? (
          <div className="drawer-empty">
            <EmptyState art="grumpy" heading="h2" title="Your box is empty" text="Let's get it shamelessly full.">
              <Link href="/menu" className="btn btn-primary" onClick={close}>Browse the menu</Link>
            </EmptyState>
          </div>
        ) : (
          <>
            <div className="drawer-body">
              <BagLines lines={lines} onNavigate={close} />
            </div>
            <div className="drawer-foot">
              <OrderTotals totals={totals} settings={settings} deliveryText="Added at checkout" />
              <Link href="/checkout" className="btn btn-primary btn-block" onClick={close}>Go to checkout</Link>
              <Link href="/cart" className="drawer-link" onClick={close}>View full bag</Link>
            </div>
          </>
        )}
      </motion.div>
    </>
  )
}
