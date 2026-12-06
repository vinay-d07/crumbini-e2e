import { quoteOrder } from '@crumbini/db'
import { body, storeRoute, tooMany } from '@/lib/store-api'

export function POST(request: Request) {
  return storeRoute(request, async () =>
    (await tooMany(request, 'quote', 60, 10)) ?? Response.json(await quoteOrder(await body(request))))
}
