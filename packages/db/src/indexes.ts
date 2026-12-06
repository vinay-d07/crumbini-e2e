import { collections } from './collections'

/** Safe to run repeatedly. The unique indexes are what stop duplicates under load. */
export async function ensureIndexes(): Promise<void> {
  const c = await collections()
  await Promise.all([
    c.products.createIndex({ slug: 1 }, { unique: true }),
    c.products.createIndex({ sortOrder: 1 }),
    c.orders.createIndex({ trackingToken: 1 }, { unique: true }),
    c.orders.createIndex({ idempotencyKey: 1 }, { unique: true }),
    c.orders.createIndex({ createdAt: -1 }),
    c.orders.createIndex({ status: 1, createdAt: -1 }),
    c.hampers.createIndex({ slug: 1 }, { unique: true }),
    c.hampers.createIndex({ sortOrder: 1 }),
    c.orders.createIndex({ coupon: 1, 'customer.phone': 1 }),
    c.orders.createIndex({ paymentStatus: 1, status: 1, createdAt: -1 }),
    c.geo.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    c.enquiries.createIndex({ createdAt: -1 }),
    c.admins.createIndex({ email: 1 }, { unique: true }),
    // MongoDB removes these once their time has passed.
    c.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    c.rateLimits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ])
}
