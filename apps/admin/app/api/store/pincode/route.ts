import { lookupPincode } from '@crumbini/db'
import { body, storeRoute, tooMany } from '@/lib/store-api'

/** District and state of a pincode, so checkout can fill them in. */
export function POST(request: Request) {
  return storeRoute(request, async () => {
    const limited = await tooMany(request, 'pincode', 30, 10)
    if (limited) return limited
    const sent = (await body(request)) as { pincode?: unknown } | null
    const pincode = typeof sent?.pincode === 'string' ? sent.pincode.trim() : ''
    const info = /^[1-9]\d{5}$/.test(pincode) ? await lookupPincode(pincode).catch(() => null) : null
    return Response.json(info ? { found: true, ...info } : { found: false })
  })
}
