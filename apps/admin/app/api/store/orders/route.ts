import { getAdminOrder, noteOrderEvent, placeOrder } from '@crumbini/db'
import { orderPlacedEmail, ownerAddress, ownerNewOrderEmail, sendMail } from '@/lib/mail'
import { body, storeRoute, tooMany } from '@/lib/store-api'

const storefront = () => process.env.STOREFRONT_URL?.replace(/\/$/, '') || 'http://localhost:3000'
const SENT = 'Order emails sent'

/**
 * Emails the customer and the owner about a new order. A retried request returns the same order,
 * so the history note stops it being emailed twice. A failed email never fails the order.
 */
async function announce(number: string) {
  try {
    const order = await getAdminOrder(number)
    if (!order || order.history.some((h) => h.event.startsWith(SENT))) return
    await noteOrderEvent(number, SENT, 'System')
    const [customer, owner] = await Promise.all([
      sendMail(order.customer.email, orderPlacedEmail(order, `${storefront()}/orders/${order.trackingToken}`)),
      sendMail(ownerAddress(), ownerNewOrderEmail(order)),
    ])
    const failed = [customer, owner].find((r) => !r.sent)
    if (failed && !failed.sent) await noteOrderEvent(number, `Email not sent: ${failed.reason}`, 'System')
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
