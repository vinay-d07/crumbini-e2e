import { getAdminOrder, placeOrder } from '@crumbini/db'
import { orderPlacedEmail, ownerAddress, ownerNewOrderEmail } from '@/lib/mail'
import { queueEmail } from '@/lib/order-mail'
import { body, storeRoute, tooMany } from '@/lib/store-api'

const storefront = () => process.env.STOREFRONT_URL?.replace(/\/$/, '') || 'http://localhost:3000'
const CUSTOMER = 'Order confirmation'

/**
 * Queues the emails to the customer and the owner about a new order. A retried request returns the
 * same order, so the history note stops it being emailed twice. A failed email never fails the order.
 */
async function announce(number: string) {
  try {
    const order = await getAdminOrder(number)
    if (!order || order.history.some((h) => h.event.startsWith(`${CUSTOMER} email queued`))) return
    await queueEmail({
      number, by: 'System', label: CUSTOMER, to: order.customer.email,
      message: orderPlacedEmail(order, `${storefront()}/orders/${order.trackingToken}`),
    })
    await queueEmail({ number, by: 'System', label: 'New order alert', to: ownerAddress(), message: ownerNewOrderEmail(order) })
  } catch (error) {
    console.error('Order emails failed:', error instanceof Error ? error.message : error)
  }
}

export function POST(request: Request) {
  return storeRoute(request, async () => {
    const limited = await tooMany(request, 'order', 20, 10)
    if (limited) return limited
    const result = await placeOrder(await body(request))
    if (result.ok) await announce(result.number)
    return Response.json(result)
  })
}
