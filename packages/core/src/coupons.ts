import { formatMoney } from './money'

/** "flat" takes a fixed amount off, such as ₹100. */
export type CouponKind = 'percent' | 'flat' | 'free_delivery'

export interface Coupon {
  /** Upper case, no spaces. */
  code: string
  kind: CouponKind
  /** Whole percent, for "percent" coupons. */
  percent: number
  /** Paise taken off, for "flat" coupons. */
  amount: number
  /** Paise. Caps a percent discount. Zero means no cap. */
  maxDiscount: number
  /** Paise. The subtotal needed to use the coupon. */
  minOrder: number
  /** ISO timestamp, or null for no expiry. */
  expiresAt: string | null
  /** Total uses allowed. Zero means unlimited. */
  usageLimit: number
  usedCount: number
  oncePerCustomer: boolean
  active: boolean
}

export function normaliseCouponCode(value: string): string {
  return value.replace(/\s+/g, '').toUpperCase().slice(0, 24)
}

export type CouponResult =
  | { ok: true; discount: number; freeDelivery: boolean; label: string }
  | { ok: false; message: string }

/** Works out what a coupon takes off. Usage counts and once-per-customer are checked by the database. */
export function applyCoupon(coupon: Coupon, subtotal: number, now: Date): CouponResult {
  if (!coupon.active) return { ok: false, message: 'That code is not active.' }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < now.getTime()) {
    return { ok: false, message: 'That code has expired.' }
  }
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    return { ok: false, message: 'That code has been used up.' }
  }
  if (subtotal < coupon.minOrder) {
    return { ok: false, message: `Add ${formatMoney(coupon.minOrder - subtotal)} more to use ${coupon.code}.` }
  }
  if (coupon.kind === 'free_delivery') {
    return { ok: true, discount: 0, freeDelivery: true, label: 'Free delivery' }
  }
  if (coupon.kind === 'flat') {
    // Never more than the treats cost: delivery is still paid.
    return { ok: true, discount: Math.min(coupon.amount, subtotal), freeDelivery: false, label: `${formatMoney(coupon.amount)} off` }
  }
  let discount = Math.round((subtotal * coupon.percent) / 100)
  if (coupon.maxDiscount > 0) discount = Math.min(discount, coupon.maxDiscount)
  return { ok: true, discount, freeDelivery: false, label: `${coupon.percent}% off` }
}

export function describeCoupon(coupon: Coupon): string {
  const what = coupon.kind === 'free_delivery' ? 'Free delivery'
    : coupon.kind === 'flat' ? `${formatMoney(coupon.amount)} off`
    : `${coupon.percent}% off`
  const cap = coupon.kind === 'percent' && coupon.maxDiscount > 0 ? `, up to ${formatMoney(coupon.maxDiscount)}` : ''
  const min = coupon.minOrder > 0 ? `, orders over ${formatMoney(coupon.minOrder)}` : ''
  return `${what}${cap}${min}`
}
