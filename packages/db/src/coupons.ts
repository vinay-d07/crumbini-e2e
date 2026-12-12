import { z } from 'zod'
import { applyCoupon, normaliseCouponCode, type Coupon, type CouponResult } from '@crumbini/core'
import { collections, type CouponDoc } from './collections'
import { InputError, isDuplicate, parseInput } from './errors'

export const couponInputSchema = z.object({
  code: z.string().transform(normaliseCouponCode).pipe(
    z.string().regex(/^[A-Z0-9_-]{3,24}$/, 'Use 3 to 24 letters or digits for the code.'),
  ),
  kind: z.enum(['percent', 'flat', 'free_delivery']),
  percent: z.number('Enter a whole percentage, such as 10.').int().min(0).max(100),
  /** Paise, for flat coupons. */
  amount: z.number('Enter the amount in rupees, such as 100.').int().min(0).max(100_000_00).default(0),
  maxDiscount: z.number().int().min(0).max(100_000_00),
  minOrder: z.number().int().min(0).max(100_000_00),
  expiresAt: z.string().refine((v) => v === '' || !Number.isNaN(Date.parse(v)), 'Enter a valid date.'),
  usageLimit: z.number('Enter a whole number.').int().min(0).max(1_000_000),
  oncePerCustomer: z.boolean(),
  active: z.boolean(),
})
  .refine((c) => c.kind !== 'percent' || c.percent >= 1, { message: 'A percent coupon needs a percentage.', path: ['percent'] })
  .refine((c) => c.kind !== 'flat' || c.amount >= 100, { message: 'Enter how many rupees it takes off.', path: ['amount'] })

export function toCoupon(doc: CouponDoc): Coupon {
  const { _id, createdAt: _created, expiresAt, ...rest } = doc
  // Coupons saved before flat ones existed have no amount.
  return { code: _id, expiresAt: expiresAt ? expiresAt.toISOString() : null, ...rest, amount: rest.amount ?? 0 }
}

export async function listCoupons(): Promise<Coupon[]> {
  const { coupons } = await collections()
  return (await coupons.find().sort({ createdAt: -1 }).toArray()).map(toCoupon)
}

export async function getCoupon(code: string): Promise<Coupon | null> {
  const { coupons } = await collections()
  const doc = await coupons.findOne({ _id: normaliseCouponCode(code) })
  return doc ? toCoupon(doc) : null
}

/** An end-of-day expiry in Asia/Kolkata for a date such as "2026-12-31". */
function expiry(value: string): Date | null {
  return value ? new Date(`${value.slice(0, 10)}T23:59:59+05:30`) : null
}

export async function createCoupon(input: unknown): Promise<void> {
  const data = parseInput(couponInputSchema, input)
  const { coupons } = await collections()
  try {
    await coupons.insertOne({
      _id: data.code, kind: data.kind, percent: data.kind === 'percent' ? data.percent : 0,
      amount: data.kind === 'flat' ? data.amount : 0, maxDiscount: data.kind === 'percent' ? data.maxDiscount : 0, minOrder: data.minOrder, expiresAt: expiry(data.expiresAt),
      usageLimit: data.usageLimit, usedCount: 0, oncePerCustomer: data.oncePerCustomer, active: data.active,
      createdAt: new Date(),
    })
  } catch (error) {
    if (!isDuplicate(error)) throw error
    throw new InputError('That code already exists.', { code: 'That code already exists.' })
  }
}

export async function updateCoupon(code: string, input: unknown): Promise<void> {
  const data = parseInput(couponInputSchema, { ...(input as object), code })
  const { coupons } = await collections()
  const result = await coupons.updateOne({ _id: code }, {
    $set: {
      kind: data.kind, percent: data.kind === 'percent' ? data.percent : 0,
      amount: data.kind === 'flat' ? data.amount : 0, maxDiscount: data.kind === 'percent' ? data.maxDiscount : 0,
      minOrder: data.minOrder, expiresAt: expiry(data.expiresAt), usageLimit: data.usageLimit,
      oncePerCustomer: data.oncePerCustomer, active: data.active,
    },
  })
  if (result.matchedCount === 0) throw new InputError('That coupon no longer exists.')
}

export async function deleteCoupon(code: string): Promise<void> {
  const { coupons } = await collections()
  await coupons.deleteOne({ _id: code })
}

/** Checks a customer's code. "phone" is optional while they are still typing. */
export async function checkCoupon(
  code: string, subtotal: number, phone: string, now: Date,
): Promise<(CouponResult & { code: string }) | null> {
  const normalised = normaliseCouponCode(code)
  if (!normalised) return null
  const coupon = await getCoupon(normalised)
  if (!coupon) return { ok: false, message: 'That code does not exist.', code: normalised }
  const result = applyCoupon(coupon, subtotal, now)
  if (result.ok && coupon.oncePerCustomer && /^[6-9]\d{9}$/.test(phone)) {
    const { orders } = await collections()
    const used = await orders.countDocuments({
      coupon: coupon.code, 'customer.phone': phone, status: { $ne: 'cancelled' },
    })
    if (used > 0) return { ok: false, message: 'You have already used that code.', code: normalised }
  }
  return { ...result, code: normalised }
}

/** Takes one use of a coupon, failing if the limit was reached in the meantime. */
export async function reserveCoupon(code: string): Promise<boolean> {
  const { coupons } = await collections()
  const result = await coupons.updateOne(
    {
      _id: code,
      active: true,
      $or: [{ usageLimit: 0 }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }],
    },
    { $inc: { usedCount: 1 } },
  )
  return result.modifiedCount === 1
}

export async function releaseCoupon(code: string): Promise<void> {
  const { coupons } = await collections()
  await coupons.updateOne({ _id: code, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } })
}
