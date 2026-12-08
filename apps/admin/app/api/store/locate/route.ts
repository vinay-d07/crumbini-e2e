import { locateAddress } from '@crumbini/db'
import { body, storeRoute, tooMany } from '@/lib/store-api'

export function POST(request: Request) {
  return storeRoute(request, async () =>
    (await tooMany(request, 'locate', 30, 10)) ?? Response.json(await locateAddress(await body(request))))
}
