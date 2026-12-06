'use client'

import { useStore } from './StoreProvider'

/** Shown on every page while the owner has the shop closed. Browsing still works. */
export function StoreClosedBanner() {
  const { settings } = useStore()
  if (!settings.storeClosed.closed) return null
  return (
    <div className="notice" role="status" style={{ textAlign: 'center', borderRadius: 0, margin: 0 }}>
      <strong>The shop is closed right now.</strong> {settings.storeClosed.message}
    </div>
  )
}
