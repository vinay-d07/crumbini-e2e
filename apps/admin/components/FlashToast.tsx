'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect } from 'react'
import { useToast } from './Toaster'

/** Shows the "?done=" message an action sends along with a redirect, then tidies the address. */
export function FlashToast() {
  const params = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const toast = useToast()
  const done = params.get('done')

  useEffect(() => {
    if (!done) return
    toast(done.slice(0, 160))
    const rest = new URLSearchParams(params)
    rest.delete('done')
    const search = rest.toString()
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false })
  }, [done, params, pathname, router, toast])

  return null
}
