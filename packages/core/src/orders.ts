import { couriersFor } from './delivery'
import type { ArtName, Courier, DeliveryArea, Order, OrderStatus, PaymentMethod, PaymentStatus } from './types'

/** The happy path, in order. "cancelled" sits outside it. */
export const ORDER_STEPS = [
  'placed', 'baking', 'packed', 'out_for_delivery', 'delivered',
] as const satisfies readonly OrderStatus[]

export const ORDER_STATUS_INFO: Record<OrderStatus, { label: string; blurb: string; art: ArtName }> = {
  placed: { label: 'Order placed', blurb: 'We got it! Ms. Crumbini is reading your order.', art: 'wink' },
  baking: { label: 'In the oven', blurb: 'Butter is melting, sugar is caramelising.', art: 'whisk' },
  packed: { label: 'Order ready', blurb: 'Boxed with love. Ribbon tied, sticker applied.', art: 'kiss' },
  out_for_delivery: { label: 'On the way', blurb: 'Your crumbs are zooming over.', art: 'shades' },
  delivered: { label: 'Delivered', blurb: 'Life happened. Now eat crumbs.', art: 'munch' },
  cancelled: { label: 'Cancelled', blurb: '', art: 'grumpy' },
}

export const PAYMENT_METHODS: readonly { id: PaymentMethod; label: string; hint: string }[] = [
  { id: 'upi', label: 'UPI', hint: 'Scan the QR with GPay, PhonePe or Paytm' },
  { id: 'card', label: 'Card', hint: 'Credit or debit' },
  { id: 'cod', label: 'Cash on delivery', hint: 'Pay the rider' },
]

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  awaiting_verification: 'Payment not verified',
  verified: 'Payment verified',
}

// No 0/O or 1/I, so an ID survives being read out or retyped.
const ID_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'

export function createOrderId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return 'MC-' + Array.from(bytes, (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('')
}

export function normaliseOrderId(value: string): string {
  return value.trim().replace(/^#/, '').replace(/\s+/g, '').toUpperCase()
}

/** Every step still ahead, so staff can jump forward, for example from baking straight to out for delivery. */
export function laterStatuses(status: OrderStatus): OrderStatus[] {
  const i = (ORDER_STEPS as readonly OrderStatus[]).indexOf(status)
  return i < 0 ? [] : ORDER_STEPS.slice(i + 1)
}

/** The step after this one, or null once the order is delivered or cancelled. */
export function nextStatus(status: OrderStatus): OrderStatus | null {
  const i = (ORDER_STEPS as readonly OrderStatus[]).indexOf(status)
  return i < 0 ? null : ORDER_STEPS[i + 1] ?? null
}

export function canCancel(status: OrderStatus): boolean {
  return status !== 'delivered' && status !== 'cancelled'
}

/** The courier is fixed once the parcel has left the kitchen. */
export function canChangeCourier(status: OrderStatus): boolean {
  return status === 'placed' || status === 'baking' || status === 'packed'
}

export function courierAllowed(area: DeliveryArea, courier: Courier): boolean {
  return couriersFor(area).includes(courier)
}

/** Why the order cannot move to its next step yet, or null if it can. */
export function advanceBlocker(
  order: Pick<Order, 'status' | 'delivery' | 'paymentStatus'>,
  target: OrderStatus | null = nextStatus(order.status),
): string | null {
  const next = target
  if (!next || !laterStatuses(order.status).includes(next)) return 'This order has no next step.'
  if (order.status === 'placed' && order.paymentStatus !== 'verified') {
    return 'Check the payment screenshot and mark the payment verified first.'
  }
  if (next === 'out_for_delivery' && !order.delivery.courier) return 'Choose a courier first.'
  return null
}

/** Things staff should know before sending an order a particular way. */
export function courierWarnings(order: Pick<Order, 'slot' | 'lines'>, courier: Courier): string[] {
  const warnings: string[] = []
  if (courier === 'india_post') {
    if (order.slot) warnings.push('India Post cannot meet the delivery date and time the customer chose.')
    const names = [...new Set(order.lines.filter((l) => !l.postable).map((l) => l.name))]
    if (names.length > 0) warnings.push(`Not marked as postable: ${names.join(', ')}.`)
  }
  if (courier === 'porter' && order.lines.some((l) => l.vehicle === 'car')) {
    warnings.push('This order needs a car, so do not book a two-wheeler.')
  }
  return warnings
}
