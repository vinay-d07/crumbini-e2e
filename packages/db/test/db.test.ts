// Runs against a real MongoDB server started just for these tests (never Atlas).
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  availableDates, haversineKm, indiaPostFee, localDeliveryFee, orderTotals, postZone, priceSelection, storeSettings,
  type OrderPricing,
} from '@crumbini/core'
import {
  InputError, addSubscriber, addressKey, countUnverified, createCoupon, setStoreClosed, verifyPayment, advanceOrder, allowAttempt, cancelOrder, closeDb, createCategory,
  createProduct, ensureIndexes, findOrderToken, getAdminOrder, getDb, getMenu, getOrderByToken,
  getOrdersByTokens, quoteOrder, getPhoto, getProductDoc, getSessionAdmin, listEnquiries, listSubscribers, logIn, logOut,
  placeOrder, saveEnquiry, saveOwner, savePhoto, seedCatalog, setCourier, setProductArchived,
  setProductInStock, setTracking, updateProduct, deleteProduct, setProductPhoto, createHamper, type ProductInput,
} from '../src'

let server: MongoMemoryServer

beforeAll(async () => {
  server = await MongoMemoryServer.create()
  process.env.MONGODB_URI = server.getUri()
  process.env.MONGODB_DB = 'crumbini_test'
  process.env.CLOUDINARY_CLOUD_NAME = 'testcloud'
}, 600_000)

afterAll(async () => {
  await closeDb()
  await server.stop()
})

beforeEach(async () => {
  await (await getDb()).dropDatabase()
  await ensureIndexes()
  await seedCatalog()
  // Addresses are looked up on the internet in real life; tests use remembered answers.
  const geo = (await getDb()).collection<{ _id: string }>('geocache')
  const forever = new Date(Date.now() + 86_400_000)
  await geo.insertMany([
    { _id: addressKey('12 Rose Street', 'Somewhere', '560001'), lat: NEAR.lat, lng: NEAR.lng, state: '', district: '', expiresAt: forever },
    { _id: 'pin:411001', lat: null, lng: null, state: 'Maharashtra', district: 'Pune', expiresAt: forever },
  ] as never)
})

const NOW = new Date('2026-11-29T06:00:00Z')
const DATE = availableDates(NOW, storeSettings)[0]!
let keys = 0

const NEAR = { lat: storeSettings.shop.lat + 0.02, lng: storeSettings.shop.lng }
const PROOF = 'https://res.cloudinary.com/testcloud/image/upload/proof.jpg'

async function request(
  { pincode = '560001', productId = 'p1', quantity = 1, couponCode = '', ...extra }:
  { pincode?: string; productId?: string; quantity?: number; couponCode?: string; proofUrl?: string } = {},
) {
  const { products } = await getMenu()
  const product = products.find((p) => p.id === productId)!
  const post = !pincode.startsWith('560')
  const subtotal = priceSelection(product).unitPrice * quantity
  const km = haversineKm(storeSettings.shop, NEAR)
  const local = localDeliveryFee(storeSettings.localDelivery, km)
  const fee = post
    ? indiaPostFee(storeSettings.indiaPost, postZone(840), quantity * (product.weightGrams ?? 500))
    : local.ok ? local.fee : 0
  const pricing: OrderPricing = {
    delivery: { method: post ? 'india_post' : 'porter', fee, deliverable: true, km, zone: null, message: '' },
    discount: 0, couponCode: '', freeDelivery: false,
  }
  return {
    details: {
      name: 'Aditi', phone: '98765 43210', email: 'a@example.com', address: '12 Rose Street', city: 'Somewhere',
      district: 'Pune', state: 'Maharashtra', pincode, date: DATE, slotId: '12-14', note: '', payment: 'upi',
      deliveryMethod: post ? 'india_post' as const : 'porter' as const,
    },
    lines: [{ productId, selections: {}, quantity }],
    proofUrl: PROOF, utr: '', couponCode,
    expectedTotal: orderTotals(storeSettings, post ? 'outstation' : 'local', subtotal, pricing).total,
    idempotencyKey: `test-key-${String(++keys).padStart(12, '0')}`,
    ...extra,
  }
}

async function place(options: Parameters<typeof request>[0] = {}) {
  const result = await placeOrder(await request(options), NOW)
  if (!result.ok) throw new Error(result.problem.message)
  return result
}

async function edit(id: string, patch: Partial<ProductInput>) {
  const doc = (await getProductDoc(id))!
  await updateProduct(id, { ...doc, ...patch })
}

const orderCount = async () => (await getDb()).collection('orders').countDocuments()

describe('seed', () => {
  it('adds only what is missing and keeps edits', async () => {
    await edit('p1', { price: 15000 })
    expect(await seedCatalog()).toEqual({ categories: 0, products: 0 })
    expect((await getProductDoc('p1'))!.price).toBe(15000)
  })
  it('marks nothing as postable', async () => {
    expect((await getMenu()).products.some((p) => p.postable)).toBe(false)
  })
})

describe('catalogue', () => {
  const input: ProductInput = {
    name: 'Test Tart', category: 'pastries', price: 20000, shortDescription: 'Short', description: 'Long',
    tags: [], allergens: ['gluten'], weight: '90 g', isBestseller: false, isNew: true, isEggless: false,
    inStock: true, postable: true, vehicle: 'bike', leadTimeDays: 2, sortOrder: 5, art: 'wink', tone: 'pink',
    options: [{ name: 'Box', choices: [{ label: 'Single', priceDelta: 0 }, { label: 'Single', priceDelta: 100 }] }],
  }

  it('creates distinct web addresses and choice ids', async () => {
    const first = (await getProductDoc(await createProduct(input)))!
    const second = (await getProductDoc(await createProduct(input)))!
    expect([first.slug, second.slug]).toEqual(['test-tart', 'test-tart-2'])
    expect(first.options[0]!.choices.map((c) => c.id)).toEqual(['single', 'single-2'])
  })
  it('keeps the web address when renamed', async () => {
    const id = await createProduct(input)
    await edit(id, { name: 'Renamed' })
    expect((await getProductDoc(id))!.slug).toBe('test-tart')
  })
  it('hides archived products from the menu without deleting them', async () => {
    await setProductArchived('p1', true)
    expect((await getMenu()).products.some((p) => p.id === 'p1')).toBe(false)
    expect(await getProductDoc('p1')).not.toBeNull()
  })
  it('refuses bad input', async () => {
    await expect(createProduct({ ...input, name: '', price: 0 })).rejects.toBeInstanceOf(InputError)
    await expect(createProduct({ ...input, category: 'nope' })).rejects.toThrow('Choose a category.')
    await expect(createProduct({
      ...input, options: [{ name: 'Off', choices: [{ label: 'Free', priceDelta: -20000 }] }],
    })).rejects.toThrow('less than ₹1')
  })
  it('builds the egg choice from the egg setting, keeping other groups', async () => {
    const id = await createProduct({ ...input, eggType: 'both', egglessExtra: 5000 })
    const doc = (await getProductDoc(id))!
    expect(doc.eggType).toBe('both')
    expect(doc.options.map((g) => g.id)).toEqual(['egg', 'box'])
    expect(doc.options[0]!.choices).toEqual([
      { id: 'with-egg', label: 'With egg', priceDelta: 0 },
      { id: 'eggless', label: 'Eggless', priceDelta: 5000 },
    ])
    // Switching to eggless only drops the choice and marks the product eggless.
    await edit(id, { eggType: 'eggless', options: doc.options.map(({ id: gid, name, choices }) => ({ id: gid, name, choices })) })
    const after = (await getProductDoc(id))!
    expect(after.options.map((g) => g.id)).toEqual(['box'])
    expect(after.isEggless).toBe(true)
    // A hand-made group called "Egg" never takes the reserved id.
    const other = await createProduct({ ...input, eggType: 'both', options: [{ name: 'Egg', choices: [{ label: 'Yes', priceDelta: 0 }] }] })
    expect((await getProductDoc(other))!.options.map((g) => g.id)).toEqual(['egg', 'egg-2'])
  })
  it('deletes a product for good, but not one inside a hamper', async () => {
    const photoId = await savePhoto(Buffer.from('only mine'), 'image/webp')
    await setProductPhoto('p1', photoId)
    const order = await place({ productId: 'p1' })
    expect(await deleteProduct('p1')).toBeTruthy()
    expect(await getProductDoc('p1')).toBeNull()
    expect(await getPhoto(photoId)).toBeNull()
    // The old order keeps its own copy of the product.
    expect((await getOrderByToken(order.token))!.lines[0]!.productId).toBe('p1')
    // The sample menu does not bring it back.
    await seedCatalog()
    expect(await getProductDoc('p1')).toBeNull()
    await expect(deleteProduct('p1')).rejects.toThrow('no longer exists')

    const { products } = await getMenu()
    await createHamper({
      name: 'Box', shortDescription: 's', description: 'd', items: [{ productId: products[0]!.id, quantity: 1 }],
      price: null, discountPercent: 0, inStock: true, sortOrder: 1, art: 'wink', tone: 'pink',
    })
    await expect(deleteProduct(products[0]!.id)).rejects.toThrow('is in the Box hamper')
  })
  it('refuses a duplicate category', async () => {
    await expect(createCategory({ name: 'Cookies', blurb: 'x', art: 'wink', tone: 'pink', sortOrder: 1 }))
      .rejects.toThrow('already a category')
  })
  it('stores photos by their contents', async () => {
    const id = await savePhoto(Buffer.from('picture'), 'image/webp')
    expect(await savePhoto(Buffer.from('picture'), 'image/webp')).toBe(id)
    expect(Buffer.from((await getPhoto(id))!.data).toString()).toBe('picture')
    expect(await getPhoto('../x')).toBeNull()
  })
})

describe('placing orders', () => {
  it('saves a priced order with a private tracking link', async () => {
    const { number, token } = await place({ quantity: 2 })
    const order = (await getOrderByToken(token))!
    expect(order.id).toBe(number)
    expect(order.totals.total % 100).toBe(0)
    expect(order.slot?.date).toBe(DATE)
    expect(order.delivery.courier).toBe('porter')
    expect(order.paymentStatus).toBe('awaiting_verification')
    expect(order.distanceKm).toBeGreaterThan(0)
    expect(token).toHaveLength(43)
  })
  it('returns the same order when a request is repeated', async () => {
    const same = await request()
    const [a, b] = [await placeOrder(same, NOW), await placeOrder(same, NOW)]
    expect(b).toEqual(a)
    expect(await orderCount()).toBe(1)
  })
  it('creates one order when two identical requests arrive together', async () => {
    const same = await request()
    const results = await Promise.all(Array.from({ length: 6 }, () => placeOrder(same, NOW)))
    expect(new Set(results.map((r) => r.ok && r.number)).size).toBe(1)
    expect(await orderCount()).toBe(1)
  })
  it('refuses a reused key with different contents', async () => {
    const first = await request()
    await placeOrder(first, NOW)
    await expect(placeOrder({ ...first, lines: [{ productId: 'p1', selections: {}, quantity: 3 }] }, NOW))
      .rejects.toThrow('different details')
  })
  it('refuses a stale price', async () => {
    const stale = await request()
    await edit('p1', { price: 19900 })
    expect(await placeOrder(stale, NOW)).toMatchObject({ ok: false, problem: { code: 'price_changed' } })
    expect(await orderCount()).toBe(0)
  })
  it('refuses sold out and archived products', async () => {
    const wanted = await request()
    await setProductInStock('p1', false)
    expect(await placeOrder(wanted, NOW)).toMatchObject({ ok: false, problem: { code: 'sold_out' } })
    await setProductArchived('p1', true)
    expect(await placeOrder(wanted, NOW)).toMatchObject({ ok: false, problem: { code: 'unavailable' } })
  })
  it('posts outside Bengaluru only what is marked postable, with no slot', async () => {
    const away = await request({ pincode: '411001' })
    expect(await placeOrder(away, NOW)).toMatchObject({ ok: false, problem: { code: 'not_postable' } })
    await edit('p1', { postable: true })
    const { token } = await place({ pincode: '411001' })
    const order = (await getOrderByToken(token))!
    expect(order.area).toBe('outstation')
    expect(order.slot).toBeNull()
    expect(order.address.state).toBe('Maharashtra')
  })
  it('respects the longest lead time', async () => {
    await edit('p1', { leadTimeDays: 3 })
    expect(await placeOrder(await request(), NOW))
      .toMatchObject({ ok: false, problem: { code: 'invalid', fields: { date: expect.any(String) } } })
  })
  it('keeps old orders unchanged when a price changes', async () => {
    const { token } = await place()
    const before = (await getOrderByToken(token))!.totals
    await edit('p1', { price: 99900, name: 'New name' })
    const after = (await getOrderByToken(token))!
    expect(after.totals).toEqual(before)
    expect(after.lines[0]!.name).toBe('Strawberry Cloud Cupcake')
  })
})

describe('payment and store rules', () => {
  it('needs a payment screenshot from our own Cloudinary', async () => {
    expect(await placeOrder(await request({ proofUrl: '' }), NOW)).toMatchObject({ ok: false, problem: { code: 'invalid' } })
    expect(await placeOrder(await request({ proofUrl: 'https://evil.example/x.jpg' }), NOW))
      .toMatchObject({ ok: false, problem: { code: 'invalid' } })
    expect(await orderCount()).toBe(0)
  })
  it('lists unverified orders until the payment is verified, once', async () => {
    const { number } = await place()
    expect(await countUnverified()).toBe(1)
    expect((await verifyPayment(number, 'owner')).changed).toBe(true)
    expect((await verifyPayment(number, 'owner')).changed).toBe(false)
    expect(await countUnverified()).toBe(0)
    expect((await getAdminOrder(number))!.paymentStatus).toBe('verified')
  })
  it('keeps a new order at "placed" until the payment is verified', async () => {
    const { number } = await place()
    await expect(advanceOrder(number, 'placed', 'owner')).rejects.toThrow('payment')
    await verifyPayment(number, 'owner')
    await setCourier(number, 'porter', 'owner')
    await advanceOrder(number, 'placed', 'owner')
  })
  it('refuses orders while the shop is closed', async () => {
    await setStoreClosed({ closed: true, message: 'Back soon' })
    expect(await placeOrder(await request(), NOW)).toMatchObject({ ok: false, problem: { message: 'Back soon' } })
    await setStoreClosed({ closed: false, message: '' })
    expect((await placeOrder(await request(), NOW)).ok).toBe(true)
  })
  it('applies a coupon once per customer and counts its use', async () => {
    await createCoupon({
      code: 'sweet10', kind: 'percent', percent: 10, maxDiscount: 0, minOrder: 0, expiresAt: '',
      usageLimit: 5, oncePerCustomer: true, active: true,
    })
    const first = await request({ couponCode: 'sweet10' })
    // The shop worked out the discount, so the expected total must include it.
    const stale = await placeOrder(first, NOW)
    expect(stale).toMatchObject({ ok: false, problem: { code: 'price_changed' } })
    const quote = await quoteOrder({
      lines: first.lines, deliveryMethod: 'porter', pincode: '560001', address: '12 Rose Street', city: 'Somewhere',
      state: '', phone: '9876543210', couponCode: 'sweet10',
    }, NOW)
    expect(quote.coupon).toMatchObject({ ok: true })
    expect(quote.totals.discount).toBeGreaterThan(0)
    const ok = await placeOrder({ ...first, expectedTotal: quote.totals.total, idempotencyKey: 'test-key-coupon-000001' }, NOW)
    expect(ok.ok).toBe(true)
    const again = await quoteOrder({
      lines: first.lines, deliveryMethod: 'porter', pincode: '560001', address: '12 Rose Street', city: 'Somewhere',
      state: '', phone: '9876543210', couponCode: 'SWEET10',
    }, NOW)
    expect(again.coupon).toMatchObject({ ok: false })
  })
})

describe('flat coupons', () => {
  it('takes a fixed amount off and needs an amount', async () => {
    await expect(createCoupon({
      code: 'flat0', kind: 'flat', percent: 0, amount: 0, maxDiscount: 0, minOrder: 0, expiresAt: '',
      usageLimit: 0, oncePerCustomer: false, active: true,
    })).rejects.toThrow('how many rupees')
    await createCoupon({
      code: 'flat50', kind: 'flat', percent: 0, amount: 5000, maxDiscount: 0, minOrder: 0, expiresAt: '',
      usageLimit: 0, oncePerCustomer: false, active: true,
    })
    const first = await request({ couponCode: 'flat50' })
    const quote = await quoteOrder({
      lines: first.lines, deliveryMethod: 'porter', pincode: '560001', address: '12 Rose Street', city: 'Somewhere',
      state: '', phone: '', couponCode: 'flat50',
    }, NOW)
    expect(quote.coupon).toMatchObject({ ok: true, label: '₹50 off' })
    expect(quote.totals.discount).toBe(5000)
  })
})

describe('delivery pin', () => {
  it('prices Porter from the pin, with no address lookup, and says so', async () => {
    const first = await request()
    const base = { lines: first.lines, deliveryMethod: 'porter' as const, pincode: '560078', address: '', city: '', state: '', phone: '', couponCode: '' }
    // Roughly 5 km from the shop.
    const pin = { lat: storeSettings.shop.lat + 0.03, lng: storeSettings.shop.lng + 0.02 }
    const quote = await quoteOrder({ ...base, ...pin }, NOW)
    expect(quote.delivery).toMatchObject({ deliverable: true, source: 'pin', pin })
    expect(quote.delivery.km).toBeGreaterThan(3)
  })

  it('refuses a pin beyond the delivery range, and a pin that is not a place', async () => {
    const first = await request()
    const base = { lines: first.lines, deliveryMethod: 'porter' as const, pincode: '560078', address: '', city: '', state: '', phone: '', couponCode: '' }
    const far = await quoteOrder({ ...base, lat: 28.61, lng: 77.2 }, NOW)
    expect(far.delivery.deliverable).toBe(false)
    const junk = await quoteOrder({ ...base, lat: 999, lng: 0 }, NOW)
    expect(junk.delivery.deliverable).toBe(false)
  })
})

describe('finding orders', () => {
  it('needs both the order number and the mobile number', async () => {
    const { number, token } = await place()
    expect(await findOrderToken(number.toLowerCase(), '+91 98765 43210')).toBe(token)
    expect(await findOrderToken(number, '9876500000')).toBeNull()
    expect(await findOrderToken({ $ne: null }, { $ne: null })).toBeNull()
    expect(await getOrderByToken(number)).toBeNull()
    expect((await getOrdersByTokens([token, 'junk'])).map((o) => o.order.id)).toEqual([number])
  })
})

describe('courier and status', () => {
  it('allows only India Post outside Bengaluru', async () => {
    await edit('p1', { postable: true })
    const { number } = await place({ pincode: '411001' })
    await expect(setCourier(number, 'porter', 'owner')).rejects.toThrow('does not deliver')
    await setCourier(number, 'india_post', 'owner')
    expect((await getAdminOrder(number))!.delivery.courier).toBe('india_post')
  })
  it('asks for confirmation before posting a Bengaluru order with a slot', async () => {
    const { number } = await place()
    await expect(setCourier(number, 'india_post', 'owner')).rejects.toThrow('warning')
    await setCourier(number, 'india_post', 'owner', { acknowledged: true })
    await setCourier(number, 'porter', 'owner')
    expect((await getAdminOrder(number))!.delivery.courier).toBe('porter')
  })
  it('starts with the courier the customer chose, then locks it once packed', async () => {
    const { number } = await place()
    await verifyPayment(number, 'owner')
    await advanceOrder(number, 'placed', 'owner')
    await advanceOrder(number, 'baking', 'owner')
    expect((await getAdminOrder(number))!.delivery.courier).toBe('porter')
    await advanceOrder(number, 'packed', 'owner')
    await expect(setCourier(number, 'india_post', 'owner', { acknowledged: true })).rejects.toThrow('no longer')
    await advanceOrder(number, 'out_for_delivery', 'owner')
    await expect(cancelOrder(number, 'delivered', 'owner')).rejects.toThrow('no longer be cancelled')
    expect((await getAdminOrder(number))!.history.length).toBeGreaterThan(4)
  })
  it('rejects a decision made on an old view of the order', async () => {
    const { number } = await place()
    await verifyPayment(number, 'owner')
    await advanceOrder(number, 'placed', 'owner')
    await expect(advanceOrder(number, 'placed', 'owner')).rejects.toThrow('changed while')
  })
  it('accepts only safe tracking details, and clears them when the courier changes', async () => {
    const { number } = await place()
    for (const bad of ['javascript:alert(1)', 'http://x.example', 'porter']) {
      await expect(setTracking(number, bad, 'owner')).rejects.toThrow('https://')
    }
    await setTracking(number, ' https://porter.example/t/1 ', 'owner')
    await setCourier(number, 'india_post', 'owner', { acknowledged: true })
    expect((await getAdminOrder(number))!.delivery).toEqual({
      courier: 'india_post', trackingUrl: '', consignmentNumber: '',
    })
    await setTracking(number, 'ee 123456789 in', 'owner')
    expect((await getAdminOrder(number))!.delivery.consignmentNumber).toBe('EE123456789IN')
  })
})

describe('enquiries', () => {
  it('saves party enquiries and one entry per subscriber', async () => {
    await saveEnquiry({
      kind: 'party', name: 'Aditi', company: '', date: '2026-12-10', headCount: '20', city: 'Bengaluru', details: '',
    }, NOW)
    await addSubscriber({ email: 'A@Example.com' })
    await addSubscriber({ email: 'a@example.com' })
    expect(await listEnquiries()).toHaveLength(1)
    expect((await listSubscribers()).map((s) => s._id)).toEqual(['a@example.com'])
    await expect(addSubscriber({ email: 'nope' })).rejects.toBeInstanceOf(InputError)
  })
})

describe('sign-in', () => {
  const email = 'owner@example.com'
  const password = 'a long test password'
  const T = Date.parse('2026-11-29T06:00:00Z')

  const owner = () => saveOwner(email, password)
  const attempt = (over: Partial<Parameters<typeof logIn>[0]> = {}, now = T) =>
    logIn({ email, password, address: '10.0.0.1', ...over }, now)

  it('needs the right email and password, and a session ends on time or on sign-out', async () => {
    await owner()
    expect(await attempt({ password: 'wrong password!' })).toEqual({ ok: false, reason: 'invalid' })
    expect(await attempt({ email: 'someone@else.example' })).toEqual({ ok: false, reason: 'invalid' })
    const good = await attempt()
    expect(good.ok).toBe(true)
    if (!good.ok) return
    expect((await getSessionAdmin(good.token, new Date(T)))?.email).toBe(email)
    expect(await getSessionAdmin(good.token, new Date(T + 13 * 3_600_000))).toBeNull()
    await logOut(good.token)
    expect(await getSessionAdmin(good.token, new Date(T))).toBeNull()
  })
  it('locks an account after five attempts in a window', async () => {
    await owner()
    for (let i = 0; i < 5; i++) await attempt({ password: 'wrong password!' })
    expect(await attempt()).toEqual({ ok: false, reason: 'too_many' })
    expect((await attempt({}, T + 16 * 60_000)).ok).toBe(true)
  })
  it('stores neither the password nor the session value', async () => {
    await owner()
    const result = await attempt()
    const db = await getDb()
    const stored = JSON.stringify([
      await db.collection('admins').find().toArray(), await db.collection('sessions').find().toArray(),
    ])
    expect(stored).not.toContain(password)
    if (result.ok) expect(stored).not.toContain(result.token)
  })
  it('refuses a short password and a bad email', async () => {
    await expect(saveOwner(email, 'short')).rejects.toBeInstanceOf(InputError)
    await expect(saveOwner('not-an-email', password)).rejects.toBeInstanceOf(InputError)
  })
  it('lets an account that still carries an old authenticator secret in with the password alone', async () => {
    const db = await getDb()
    await owner()
    await db.collection('admins').updateOne({ email }, { $set: { totpSecret: 'old', lastTotpStep: 5 } })
    const result = await attempt()
    expect(result.ok).toBe(true)
    // Resetting the password clears the leftovers.
    await owner()
    expect(await db.collection('admins').findOne({ email, totpSecret: { $exists: true } })).toBeNull()
  })
  it('signs everyone out when the password is reset', async () => {
    await owner()
    const result = await attempt()
    await owner()
    if (result.ok) expect(await getSessionAdmin(result.token, new Date(T))).toBeNull()
  })
  it('counts attempts per window', async () => {
    const hits = []
    for (let i = 0; i < 3; i++) hits.push(await allowAttempt('k', 2, 1000, 5000))
    expect(hits).toEqual([true, true, false])
    expect(await allowAttempt('k', 2, 1000, 6000)).toBe(true)
  })
})
