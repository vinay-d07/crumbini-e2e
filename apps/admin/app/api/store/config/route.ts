import { getStoreSettings } from '@crumbini/db'
import { storeRoute } from '@/lib/store-api'

export const dynamic = 'force-dynamic'

export function GET(request: Request) {
  return storeRoute(request, async () => Response.json(await getStoreSettings()))
}
