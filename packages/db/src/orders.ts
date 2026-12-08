import { createHash, randomBytes } from 'node:crypto'
import type { Filter } from 'mongodb'
import { z } from 'zod'
import {
  COURIER_LABELS, ORDER_STATUS_INFO, advanceBlocker, areaFor, bagWeightGrams, buildOrder, canCancel,
  canChangeCourier, courierAllowed, courierWarnings, createOrderId, nextStatus, normaliseOrderId, normalisePhone,
  orderRequestSchema, orderTotals, priceSelection, type Courier, type DeliveryMethod, type DeliveryQuote,
  type Order, type OrderPricing, type OrderProblem, type OrderStatus, type Product, type StoreSettings,
  type Totals,
} from '@crumbini/core'
import { checkCoupon, releaseCoupon, reserveCoupon } from './coupons'
import { collections, type OrderDoc } from './collections'
import { InputError, isDuplicate, parseInput } from './errors'
import { getMenu } from './menu'
import { quoteDelivery } from './quote'
import { getStoreSettings } from './settings'

export type AdminOrder = Order & Pick<OrderDoc, 'trackingToken' | 'history' | 'proofUrl' | 'verifiedAt' | 'verifiedBy'>

export function toOrder(doc: OrderDoc): Order {
  return {
    id: doc._id,
    createdAt: doc.createdAt.toISOString(),
    status: doc.status,
    area: doc.area,
    customer: doc.customer,
    address: doc.address,
    slot: doc.slot,
    note: doc.note,
    payment: doc.payment,
    paymentStatus: doc.paymentStatus === 'verified' ? 'verified' : 'awaiting_verification',
    utr: doc.utr ?? '',
    distanceKm: doc.distanceKm ?? null,
    pin: doc.pin ?? null,
    coupon: doc.coupon ?? '',
    lines: doc.lines,
    totals: doc.totals,
    delivery: doc.delivery,
  }
}

const toAdminOrder = (doc: OrderDoc): AdminOrder => ({
  ...toOrder(doc),
  trackingToken: doc.trackingToken,
  history: doc.history,
  proofUrl: doc.proofUrl ?? '',
  verifiedAt: doc.verifiedAt,
  verifiedBy: doc.verifiedBy,
})

/** Payment screenshots must be ones this shop uploaded to Cloudinary. */
function isOurProof(url: string): boolean {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME?.trim()
  return !!cloud && url.startsWith(`https://res.cloudinary.com/${cloud}/`)
}

export const quoteRequestSchema = z.object({
  lines: orderRequestSchema.shape.lines,
  deliveryMethod: z.enum(['porter', 'india_post']),
  pincode: z.string().max(10), address: z.string().max(400), city: z.string().max(80), state: z.string().max(80),
  phone: z.string().max(20),
  couponCode: z.string().max(40),
  lat: z.number().nullable().optional(), lng: z.number().nullable().optional(),
})

type PricingInput = Pick<z.infer<typeof quoteRequestSchema>, 'lines' | 'deliveryMethod' | 'pincode' | 'address' | 'city' | 'state' | 'phone' | 'couponCode' | 'lat' | 'lng'>

/** Subtotal and weight of the lines that are still on the menu. Unknown lines are left for buildOrder to refuse. */
function bagFigures(lines: PricingInput['lines'], products: readonly Product[]) {
  let subtotal = 0
  const weighed: { quantity: number; weightGrams?: number }[] = []
  for (const line of lines) {
    const product = products.find((p) => p.id === line.productId)
    if (!product) continue
    subtotal += priceSelection(product, line.selections).unitPrice * line.quantity
    weighed.push({ quantity: line.quantity, weightGrams: product.weightGrams })
  }
  return { subtotal, weightGrams: bagWeightGrams(weighed) }
}

export type CouponNote = { ok: true; code: string; label: string } | { ok: false; code: string; message: string }

/** Everything the server decides about an order's price, apart from the products themselves. */
async function resolvePricing(
  input: PricingInput, products: readonly Product[], settings: StoreSettings, now: Date,
): Promise<{ pricing: OrderPricing; coupon: CouponNote | null; subtotal: number }> {
  const { subtotal, weightGrams } = bagFigures(input.lines, products)
  const delivery = await quoteDelivery({
    method: input.deliveryMethod, pincode: input.pincode, address: input.address, city: input.city,
    state: input.state, weightGrams, lat: input.lat, lng: input.lng,
  }, settings)
  const checked = await checkCoupon(input.couponCode, subtotal, normalisePhone(input.phone), now)
  const applied = checked?.ok ? checked : null
  const coupon: CouponNote | null = !checked ? null
    : checked.ok ? { ok: true, code: checked.code, label: checked.label }
    : { ok: false, code: checked.code, message: checked.message }
  return {
    subtotal,
    coupon,
    pricing: {
      delivery, discount: applied?.discount ?? 0, freeDelivery: applied?.freeDelivery ?? false,
      couponCode: applied ? checked!.code : '',
    },
  }
}

export interface OrderQuote {
  delivery: DeliveryQuote
  coupon: CouponNote | null
  totals: Totals
  closed: boolean
}

/** What the checkout page shows before the customer pays. */
export async function quoteOrder(input: unknown, now = new Date()): Promise<OrderQuote> {
  const request = parseInput(quoteRequestSchema, input)
  const [{ products }, settings] = await Promise.all([getMenu(), getStoreSettings()])
  const { pricing, coupon, subtotal } = await resolvePricing(request, products, settings, now)
  const area = areaFor(request.pincode, request.deliveryMethod)
  return {
    delivery: pricing.delivery, coupon, closed: settings.storeClosed.closed,
    totals: orderTotals(settings, area, subtotal, pricing),
  }
}

export type PlaceResult =
  | { ok: true; number: string; token: string }
  | { ok: false; problem: OrderProblem }

/**
 * Creates an order at most once per idempotency key. Repeating the same request returns
 * the first order; the unique index settles two requests that arrive together.
 */
export async function placeOrder(input: unknown, now = new Date()): Promise<PlaceResult> {
  const request = parseInput(orderRequestSchema, input)
  const { idempotencyKey, ...content } = request
  const requestHash = createHash('sha256').update(JSON.stringify(content)).digest('hex')
  const { orders } = await collections()

  const earlier = async (): Promise<PlaceResult | null> => {
    const found = await orders.findOne({ idempotencyKey })
    if (!found) return null
    if (found.requestHash !== requestHash) {
      throw new InputError('This order was already sent with different details. Please try again.')
    }
    return { ok: true, number: found._id, token: found.trackingToken }
  }

  const repeat = await earlier()
  if (repeat) return repeat

  const [{ products }, settings] = await Promise.all([getMenu(), getStoreSettings()])
  if (settings.storeClosed.closed) {
    return { ok: false, problem: { code: 'unavailable', message: settings.storeClosed.message } }
  }
  if (!isOurProof(request.proofUrl)) {
    return { ok: false, problem: { code: 'invalid', message: 'Please add your payment screenshot again.', fields: { proof: 'Please add your payment screenshot again.' } } }
  }
  const { pricing, coupon } = await resolvePricing(
    { ...request.details, lines: request.lines, couponCode: request.couponCode }, products, settings, now,
  )
  if (coupon && !coupon.ok) {
    return { ok: false, problem: { code: 'invalid', message: coupon.message, fields: { coupon: coupon.message } } }
  }
  const built = buildOrder(request, products, settings, now, pricing)
  if (!built.ok) return built
  const draft = built.draft

  // The coupon use is taken first, so two customers cannot both win the last one.
  if (pricing.couponCode && !(await reserveCoupon(pricing.couponCode))) {
    return { ok: false, problem: { code: 'invalid', message: 'That code has just been used up.', fields: { coupon: 'That code has just been used up.' } } }
  }
  let placed = false
  try {
    const result = await insertOrder()
    placed = result.ok
    return result
  } finally {
    if (!placed && pricing.couponCode) await releaseCoupon(pricing.couponCode)
  }

  async function insertOrder(): Promise<PlaceResult> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const number = createOrderId()
    const token = randomBytes(32).toString('base64url')
    try {
      await orders.insertOne({
        _id: number,
        trackingToken: token,
        idempotencyKey,
        requestHash,
        ...draft,
        status: 'placed',
        proofUrl: request.proofUrl,
        // The customer's choice, which staff can still change.
        delivery: { courier: pricing.delivery.method, trackingUrl: '', consignmentNumber: '' },
        history: [{ at: now, event: 'Order placed', by: 'Customer' }],
        createdAt: now,
        updatedAt: now,
      })
      return { ok: true, number, token }
    } catch (error) {
      if (isDuplicate(error, 'idempotencyKey')) {
        const winner = await earlier()
        if (winner) return winner
      }
      // A repeated order number is rare; try another one.
      if (!isDuplicate(error, '_id')) throw error
    }
  }
  throw new Error('Could not find a free order number.')
  }
}

const isToken = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value)

export async function getOrderByToken(token: string): Promise<Order | null> {
  if (!isToken(token)) return null
  const { orders } = await collections()
  const doc = await orders.findOne({ trackingToken: token })
  return doc ? toOrder(doc) : null
}

export interface OrderSummary {
  token: string
  order: Order
}

export async function getOrdersByTokens(tokens: unknown): Promise<OrderSummary[]> {
  const wanted = Array.isArray(tokens) ? tokens.filter(isToken).slice(0, 20) : []
  if (wanted.length === 0) return []
  const { orders } = await collections()
  const docs = await orders.find({ trackingToken: { $in: wanted } }).sort({ createdAt: -1 }).toArray()
  return docs.map((doc) => ({ token: doc.trackingToken, order: toOrder(doc) }))
}

/** An order number alone reveals nothing: the mobile number must match too. */
export async function findOrderToken(number: unknown, phone: unknown): Promise<string | null> {
  if (typeof number !== 'string' || typeof phone !== 'string') return null
  const { orders } = await collections()
  const doc = await orders.findOne(
    { _id: normaliseOrderId(number), 'customer.phone': normalisePhone(phone) },
    { projection: { trackingToken: 1 } },
  )
  return doc?.trackingToken ?? null
}

export type OrderFilter = 'unverified' | 'verified' | 'delivered' | 'cancelled'

const OPEN: OrderStatus[] = ['placed', 'baking', 'packed', 'out_for_delivery']

const FILTERS: Record<OrderFilter, Filter<OrderDoc>> = {
  unverified: { status: { $in: OPEN }, paymentStatus: { $ne: 'verified' } },
  verified: { status: { $in: OPEN }, paymentStatus: 'verified' },
  delivered: { status: 'delivered' },
  cancelled: { status: 'cancelled' },
}

export async function listAdminOrders(filter: OrderFilter, limit = 200): Promise<AdminOrder[]> {
  const { orders } = await collections()
  const docs = await orders
    .find(FILTERS[filter])
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray()
  return docs.map(toAdminOrder)
}

async function requireOrder(number: string): Promise<OrderDoc> {
  const { orders } = await collections()
  const doc = await orders.findOne({ _id: number })
  if (!doc) throw new InputError('That order does not exist.')
  return doc
}

export async function getAdminOrder(number: string): Promise<AdminOrder | null> {
  const { orders } = await collections()
  const doc = await orders.findOne({ _id: number })
  return doc ? toAdminOrder(doc) : null
}

const STALE = 'This order changed while you were looking at it. Check it and try again.'

/** Applies a change only if the order is still in the state the decision was based on. */
async function change(
  doc: OrderDoc,
  set: Partial<Pick<OrderDoc, 'status' | 'delivery'>>,
  event: string,
  by: string,
): Promise<void> {
  const { orders } = await collections()
  const now = new Date()
  const result = await orders.updateOne(
    { _id: doc._id, status: doc.status, updatedAt: doc.updatedAt },
    { $set: { ...set, updatedAt: now }, $push: { history: { at: now, event, by } } },
  )
  if (result.modifiedCount === 0) throw new InputError(STALE)
}

export async function countUnverified(): Promise<number> {
  const { orders } = await collections()
  return orders.countDocuments(FILTERS.unverified)
}

/**
 * Marks the payment as checked against the bank. Returns the order so the caller can send
 * the confirmation. Doing it twice changes nothing.
 */
export async function verifyPayment(number: string, by: string): Promise<{ order: AdminOrder; changed: boolean }> {
  const doc = await requireOrder(number)
  if (doc.status === 'cancelled') throw new InputError('This order is cancelled.')
  if (doc.paymentStatus === 'verified') return { order: toAdminOrder(doc), changed: false }
  const { orders } = await collections()
  const now = new Date()
  const result = await orders.updateOne(
    { _id: number, paymentStatus: { $ne: 'verified' } },
    {
      $set: { paymentStatus: 'verified', verifiedAt: now, verifiedBy: by, updatedAt: now },
      $push: { history: { at: now, event: 'Payment verified', by } },
    },
  )
  const fresh = await requireOrder(number)
  return { order: toAdminOrder(fresh), changed: result.modifiedCount === 1 }
}

export async function noteOrderEvent(number: string, event: string, by: string): Promise<void> {
  const { orders } = await collections()
  await orders.updateOne({ _id: number }, { $push: { history: { at: new Date(), event, by } } })
}

/** Moves an order forward: to the next step, or to any later one when "target" is given. */
export async function advanceOrder(number: string, from: string, by: string, target?: string): Promise<void> {
  const doc = await requireOrder(number)
  if (doc.status !== from) throw new InputError(STALE)
  const next = target ? (target as OrderStatus) : nextStatus(doc.status)
  const blocker = advanceBlocker(doc, next)
  if (blocker || !next) throw new InputError(blocker ?? 'This order has no next step.')
  await change(doc, { status: next }, ORDER_STATUS_INFO[next].label, by)
}

export async function cancelOrder(number: string, from: string, by: string): Promise<void> {
  const doc = await requireOrder(number)
  if (doc.status !== from) throw new InputError(STALE)
  if (!canCancel(doc.status)) throw new InputError('This order can no longer be cancelled.')
  await change(doc, { status: 'cancelled' }, 'Cancelled', by)
}

/**
 * Chooses who delivers. "acknowledged" confirms the person saw the warnings, such as
 * India Post being unable to meet a booked time slot.
 */
export async function setCourier(
  number: string,
  courier: Courier,
  by: string,
  { acknowledged = false }: { acknowledged?: boolean } = {},
): Promise<void> {
  const doc = await requireOrder(number)
  if (!canChangeCourier(doc.status)) throw new InputError('The courier can no longer be changed.')
  if (!(courier in COURIER_LABELS) || !courierAllowed(doc.area, courier)) {
    throw new InputError('That courier does not deliver to this address.')
  }
  if (courierWarnings(doc, courier).length > 0 && !acknowledged) {
    throw new InputError('Tick the box to confirm you have read the warning.')
  }
  if (doc.delivery.courier === courier) return
  // Tracking details belong to the old courier, so they are cleared.
  await change(
    doc,
    { delivery: { courier, trackingUrl: '', consignmentNumber: '' } },
    `Courier set to ${COURIER_LABELS[courier]}`,
    by,
  )
}

export async function setTracking(number: string, value: string, by: string): Promise<void> {
  const doc = await requireOrder(number)
  const { courier } = doc.delivery
  if (doc.status === 'cancelled') throw new InputError('This order is cancelled.')
  if (!courier) throw new InputError('Choose a courier first.')
  const delivery = { ...doc.delivery }
  const text = value.trim()
  if (courier === 'porter') {
    if (text && !isWebLink(text)) {
      throw new InputError('Paste the full Porter tracking link, starting with https://.')
    }
    delivery.trackingUrl = text
  } else {
    const consignment = text.replace(/\s+/g, '').toUpperCase()
    if (consignment && !/^[A-Z0-9]{8,20}$/.test(consignment)) {
      throw new InputError('Enter the consignment number: 8 to 20 letters and digits.')
    }
    delivery.consignmentNumber = consignment
  }
  await change(doc, { delivery }, text ? 'Tracking details saved' : 'Tracking details removed', by)
}

/** Only https, so a saved link can never run script in a customer's browser. */
function isWebLink(value: string): boolean {
  if (value.length > 500) return false
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}
