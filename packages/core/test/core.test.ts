import { describe, expect, it } from 'vitest'
import {
  amountToFreeDelivery, availableDates, checkoutSchema, composeAddress, clampQuantity, computeTotals, createOrderId,
  courierWarnings, couriersFor, deliveryArea, fieldErrors, filterProducts, nextStatus, paymentMethodsFor,
  pricingFor, formatMoney, kitchenDate, lineKey, normalisePhone, parseProductFilters,
  partyEnquiryMessage, partyEnquirySchema, priceSelection, relatedProducts, whatsappUrl,
  applyCoupon, eggOption, eggTypeOf, egglessExtra, haversineKm, indiaPostFee, localDeliveryFee, postZone, postZoneFromState, storeSettings,
  type Coupon, type Product, type StoreSettings,
} from '../src'

const settings: StoreSettings = {
  ...storeSettings,
  deliveryFee: 4900, freeDeliveryAbove: 99900, taxPercent: 5,
  cities: ['Bengaluru', 'Pune'], codEnabled: false,
  outstation: { deliveryFee: 8000, freeDeliveryAbove: 150000 },
  slots: [{ id: 'noon', start: '12:00', end: '14:00' }],
  preorderWindow: { minDaysAhead: 1, maxDaysAhead: 3 },
  contact: { phone: '+91 90000 00000', whatsapp: '919000000000', email: 'a@b.example', instagram: 'x' },
}

const product = (over: Partial<Product>): Product => ({
  id: 'p', slug: 'p', name: 'Plain', category: 'cookies', price: 10000, shortDescription: '', description: '',
  tags: [], allergens: [], weight: '', inStock: true, postable: false, vehicle: 'bike', leadTimeDays: 0,
  art: 'wink', tone: 'pink', ...over,
})

describe('money', () => {
  it('formats paise in en-IN rupees', () => {
    expect(formatMoney(12900)).toBe('₹129')
    expect(formatMoney(12345600)).toBe('₹1,23,456')
    expect(formatMoney(645)).toBe('₹6.45')
  })
})

describe('pricing', () => {
  it('charges delivery below the threshold and taxes only the food', () => {
    expect(computeTotals(12900, settings))
      .toEqual({ subtotal: 12900, discount: 0, delivery: 4900, tax: 645, rounding: -45, total: 18400 })
  })
  it('is free exactly at the threshold', () => {
    expect(computeTotals(99900, settings).delivery).toBe(0)
    expect(computeTotals(99899, settings).delivery).toBe(4900)
    expect(amountToFreeDelivery(99000, settings)).toBe(900)
    expect(amountToFreeDelivery(120000, settings)).toBe(0)
  })
  it('taxes subtotal minus discount', () => {
    expect(computeTotals(20000, settings, 5000).tax).toBe(750)
  })
  it('charges nothing for an empty bag', () => {
    expect(computeTotals(0, settings).total).toBe(0)
  })
  it('prices options and falls back to the default for unknown choices', () => {
    const p = product({
      options: [{
        id: 'box', name: 'Box',
        choices: [{ id: '1', label: 'Single', priceDelta: 0 }, { id: '4', label: 'Box of 4', priceDelta: 25000 }],
      }],
    })
    expect(priceSelection(p, { box: '4' })).toEqual({ selections: { box: '4' }, unitPrice: 35000, label: 'Box of 4' })
    expect(priceSelection(p, { box: 'nope' }).unitPrice).toBe(10000)
    expect(lineKey('p', { b: '2', a: '1' })).toBe('p|a=1|b=2')
  })
  it('keeps quantities within 1 to 50', () => {
    expect([clampQuantity(0), clampQuantity(51), clampQuantity(2.9), clampQuantity(NaN)]).toEqual([1, 50, 2, 1])
  })
})

describe('dates', () => {
  it('uses the India calendar day, not UTC', () => {
    const lateEvening = new Date('2026-11-28T19:00:00Z') // 00:30 on the 29th in India
    expect(kitchenDate(lateEvening)).toBe('2026-11-29')
    expect(availableDates(lateEvening, settings)).toEqual(['2026-11-30', '2026-12-01', '2026-12-02'])
  })
  it('moves the window later for a long lead time', () => {
    const now = new Date('2026-11-28T06:00:00Z')
    expect(availableDates(now, settings, 4)).toEqual(['2026-12-02', '2026-12-03', '2026-12-04'])
  })
})

describe('checkout validation', () => {
  const now = new Date('2026-11-28T06:00:00Z')
  const good = {
    name: 'Aditi', phone: '+91 98765 43210', email: 'a@example.com', address: '12 Rose Street', city: 'Bengaluru',
    district: 'Bengaluru Urban', state: 'Karnataka', pincode: '560001', date: '2026-11-29', slotId: 'noon', note: '', payment: 'upi' as const,
  }
  const local = checkoutSchema(settings, now, { area: 'local' })
  const away = checkoutSchema(settings, now, { area: 'outstation' })
  it('accepts a complete order and normalises the phone number', () => {
    expect(local.parse(good).phone).toBe('9876543210')
    expect(normalisePhone('09876543210')).toBe('9876543210')
    expect(normalisePhone('9198765432')).toBe('9198765432')
  })
  it('returns the specified messages', () => {
    const result = local.safeParse({
      ...good, name: '', phone: '12345', email: 'x@', address: 'short', pincode: '12',
    })
    expect(result.success).toBe(false)
    if (result.success) return
    expect(fieldErrors(result.error)).toEqual({
      name: 'Add your name so we know who the crumbs are for.',
      phone: 'Enter a 10-digit mobile number, e.g. 98765 43210.',
      email: 'Enter an email like name@example.com for your receipt.',
      address: 'Add a house number and street so our rider can find you.',
      pincode: 'Pincodes have 6 digits.',
    })
  })
  it('refuses same-day delivery', () => {
    expect(local.safeParse({ ...good, date: '2026-11-28' }).success).toBe(false)
  })
  it('needs a district and state, and no date or slot, outside Bengaluru', () => {
    const missing = away.safeParse({ ...good, pincode: '411001', district: '', state: '' })
    expect(!missing.success && fieldErrors(missing.error)).toEqual({
      district: 'Add your district.',
      state: 'Choose your state.',
    })
    const parsed = away.parse({ ...good, pincode: '411001', state: 'Maharashtra', date: 'junk', slotId: 'junk' })
    expect([parsed.date, parsed.slotId]).toEqual(['', ''])
  })
  it('joins the address parts with the area last', () => {
    expect(composeAddress({ house: 'Flat 4B, Rose Apts', street: '17th Main, JP Nagar', landmark: 'near the temple' }))
      .toBe('Flat 4B, Rose Apts, Near the temple, 17th Main, JP Nagar')
  })
  it('accepts UPI only', () => {
    expect(local.safeParse({ ...good, payment: 'cod' }).success).toBe(false)
    expect(paymentMethodsFor(settings, 'local')).toEqual(['upi'])
  })
})

describe('party enquiries', () => {
  const schema = partyEnquirySchema(settings, new Date('2026-11-28T06:00:00Z'))
  const base = {
    kind: 'party' as const, name: 'Aditi', company: 'Ignored', date: '2026-12-05', headCount: '25',
    city: 'Pune', details: '',
  }
  it('separates a missing date from a date that is too early', () => {
    const missing = schema.safeParse({ ...base, date: '' })
    const early = schema.safeParse({ ...base, date: '2026-11-28' })
    expect(!missing.success && fieldErrors(missing.error).date).toBe('Pick the date you need the order.')
    expect(!early.success && fieldErrors(early.error).date).toBe('We bake to order, so choose tomorrow or later.')
  })
  it('writes the message and leaves out the company for parties', () => {
    const text = partyEnquiryMessage(schema.parse(base))
    expect(text).toContain('Number of people: 25')
    expect(text).not.toContain('Company')
    expect(whatsappUrl('91 90000', 'a b&c')).toBe('https://wa.me/9190000?text=a%20b%26c')
  })
})

describe('catalogue', () => {
  const list = [
    product({ id: '1', name: 'Choc Cookie', price: 300 }),
    product({ id: '2', name: 'Lemon Cupcake', category: 'cupcakes', price: 100, isEggless: true }),
    product({ id: '3', name: 'Brownie', category: 'brownies', price: 200, tags: ['chocolate'], isBestseller: true }),
    product({ id: '5', name: 'Either Cake', price: 400, options: [eggOption(5000)] }),
  ]
  it('parses URL filters and ignores unknown values', () => {
    expect(parseProductFilters({ category: 'zzz', sort: 'bad', eggless: '1' }, ['cookies']))
      .toEqual({ category: undefined, q: undefined, egg: 'eggless', sort: 'featured' })
    expect(parseProductFilters({ egg: 'egg' }, []).egg).toBe('egg')
    expect(parseProductFilters({ egg: 'nope' }, []).egg).toBe('all')
  })
  it('searches, filters and sorts without changing the input', () => {
    expect(filterProducts(list, { q: 'choc' }).map((p) => p.id)).toEqual(['1', '3'])
    expect(filterProducts(list, { egg: 'eggless' }).map((p) => p.id)).toEqual(['2', '5'])
    expect(filterProducts(list, { egg: 'egg' }).map((p) => p.id)).toEqual(['1', '3', '5'])
    expect(filterProducts(list, { sort: 'price-asc' }).map((p) => p.id)).toEqual(['2', '3', '1', '5'])
    expect(list.map((p) => p.id)).toEqual(['1', '2', '3', '5'])
  })
  it('reads how a product is made, also from older records', () => {
    expect(eggTypeOf({ isEggless: true })).toBe('eggless')
    expect(eggTypeOf({ options: [eggOption(0)] })).toBe('both')
    expect(eggTypeOf({})).toBe('egg')
    expect(egglessExtra({ options: [eggOption(5000)] })).toBe(5000)
  })
  it('recommends the same category, then bestsellers', () => {
    const more = [...list, product({ id: '4' })]
    expect(relatedProducts(list[0]!, more).map((p) => p.id)).toEqual(['5', '4', '3'])
  })
  it('makes readable order ids', () => {
    expect(createOrderId()).toMatch(/^MC-[2-9A-HJ-NP-Z]{8}$/)
  })
})

describe('delivery', () => {
  it('treats 560 pincodes as Bengaluru', () => {
    expect([deliveryArea('560102'), deliveryArea('411001'), deliveryArea('56')])
      .toEqual(['local', 'outstation', 'outstation'])
    expect(couriersFor('outstation')).toEqual(['india_post'])
    expect(couriersFor('local')).toEqual(['porter', 'india_post'])
  })
  it('prices each area separately', () => {
    expect(computeTotals(10000, pricingFor(settings, 'outstation')).delivery).toBe(8000)
    expect(computeTotals(10000, pricingFor(settings, 'local')).delivery).toBe(4900)
  })
  it('warns about unsuitable couriers', () => {
    const line = { postable: false, vehicle: 'car' as const, name: 'Cake' }
    const order = { slot: { date: 'd', slotId: 's', start: 'a', end: 'b' }, lines: [line as never] }
    expect(courierWarnings(order, 'india_post')).toHaveLength(2)
    expect(courierWarnings(order, 'porter')).toHaveLength(1)
  })
  it('steps through statuses in order', () => {
    expect([nextStatus('placed'), nextStatus('delivered'), nextStatus('cancelled')]).toEqual(['baking', null, null])
  })
})

describe('local delivery fee', () => {
  const cfg = storeSettings.localDelivery
  it('charges the base fare inside the base distance', () => {
    const q = localDeliveryFee(cfg, 1.5)
    expect(q.ok && q.fee).toBe(cfg.baseFee)
  })
  it('adds a rate for each started km after that, using the road factor', () => {
    const q = localDeliveryFee(cfg, 4) // 5.2 road km -> 3 extra km
    expect(q.ok && q.fee).toBe(cfg.baseFee + 3 * cfg.perKm)
  })
  it('refuses beyond the maximum radius', () => {
    expect(localDeliveryFee(cfg, 12).ok).toBe(false)
  })
  it('measures distance on a sphere', () => {
    expect(haversineKm({ lat: 12.9, lng: 77.58 }, { lat: 12.9, lng: 77.58 })).toBe(0)
    expect(haversineKm({ lat: 12.9, lng: 77.58 }, { lat: 12.99, lng: 77.58 })).toBeCloseTo(10, 0)
  })
})

describe('india post fee', () => {
  const cfg = storeSettings.indiaPost
  it('picks the zone from the distance', () => {
    expect(postZone(150)).toBe('near')
    expect(postZone(500)).toBe('mid')
    expect(postZone(1500)).toBe('far')
    expect(postZone(2500)).toBe('remote')
  })
  it('falls back to the state when the place is not found', () => {
    expect(postZoneFromState(cfg, 'karnataka')).toBe('near')
    expect(postZoneFromState(cfg, 'Bihar')).toBe('far')
  })
  it('takes the first weight band that fits, plus packing', () => {
    expect(indiaPostFee(cfg, 'near', 400)).toBe(7000 + cfg.packingFee)
    expect(indiaPostFee(cfg, 'far', 900)).toBe(23000 + cfg.packingFee)
  })
  it('costs more the farther the parcel goes', () => {
    expect(indiaPostFee(cfg, 'mid', 500)).toBeGreaterThan(indiaPostFee(cfg, 'near', 500))
    expect(indiaPostFee(cfg, 'remote', 500)).toBeGreaterThan(indiaPostFee(cfg, 'far', 500))
  })
  it('adds per 500 g beyond the last band', () => {
    expect(indiaPostFee(cfg, 'near', 2600)).toBe(16000 + 2 * 3500 + cfg.packingFee)
  })
})

describe('coupons', () => {
  const base: Coupon = {
    code: 'SWEET10', kind: 'percent', percent: 10, amount: 0, maxDiscount: 10000, minOrder: 50000, expiresAt: null,
    usageLimit: 0, usedCount: 0, oncePerCustomer: false, active: true,
  }
  const now = new Date('2026-12-06T00:00:00Z')
  it('takes a percentage, capped', () => {
    expect(applyCoupon(base, 60000, now)).toMatchObject({ ok: true, discount: 6000 })
    expect(applyCoupon(base, 500000, now)).toMatchObject({ ok: true, discount: 10000 })
  })
  it('refuses below the minimum, expired, used up or inactive', () => {
    expect(applyCoupon(base, 40000, now).ok).toBe(false)
    expect(applyCoupon({ ...base, expiresAt: '2026-12-01T00:00:00Z' }, 60000, now).ok).toBe(false)
    expect(applyCoupon({ ...base, usageLimit: 5, usedCount: 5 }, 60000, now).ok).toBe(false)
    expect(applyCoupon({ ...base, active: false }, 60000, now).ok).toBe(false)
  })
  it('can waive delivery', () => {
    expect(applyCoupon({ ...base, kind: 'free_delivery' }, 60000, now)).toMatchObject({ ok: true, freeDelivery: true })
  })
  it('takes a flat amount off, never more than the subtotal', () => {
    const flat: Coupon = { ...base, kind: 'flat', amount: 10000, minOrder: 0 }
    expect(applyCoupon(flat, 60000, now)).toMatchObject({ ok: true, discount: 10000, label: '₹100 off' })
    expect(applyCoupon(flat, 8000, now)).toMatchObject({ ok: true, discount: 8000 })
  })
})
