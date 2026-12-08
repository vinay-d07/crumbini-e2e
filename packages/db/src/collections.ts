import type { Binary } from 'mongodb'
import type { ArtName, Category, Coupon, Order, PartyEnquiry, Product, StoreSettings, Tone } from '@crumbini/core'
import { getDb } from './client'

export type CategoryDoc = Omit<Category, 'id'> & {
  _id: string
  sortOrder: number
  archived: boolean
  createdAt: Date
  updatedAt: Date
}

export type ProductDoc = Omit<Product, 'id' | 'photo' | 'options'> & {
  _id: string
  options: NonNullable<Product['options']>
  photoId: string | null
  sortOrder: number
  archived: boolean
  createdAt: Date
  updatedAt: Date
}

export interface PhotoDoc {
  /** SHA-256 of the bytes, so a photo URL never changes meaning. */
  _id: string
  data: Binary
  contentType: string
  bytes: number
  createdAt: Date
}

export interface HistoryEntry {
  at: Date
  event: string
  by: string
}

export type OrderDoc = Omit<Order, 'id' | 'createdAt'> & {
  /** The order number, for example "MC-7K3F9QXA". */
  _id: string
  /** Long random secret in the customer's tracking link. */
  trackingToken: string
  idempotencyKey: string
  requestHash: string
  /** Cloudinary link to the customer's payment screenshot. */
  proofUrl: string
  verifiedAt?: Date
  verifiedBy?: string
  history: HistoryEntry[]
  createdAt: Date
  updatedAt: Date
}

export type SettingsDoc = Partial<Pick<
  StoreSettings, 'shop' | 'storeClosed' | 'localDelivery' | 'indiaPost' | 'freeDeliveryAbove'
>> & { _id: 'main'; outstationFreeAbove?: number; updatedAt: Date }

export type CouponDoc = Omit<Coupon, 'code' | 'expiresAt'> & {
  /** The code itself. */
  _id: string
  expiresAt: Date | null
  createdAt: Date
}

export interface HamperDoc {
  _id: string
  slug: string
  name: string
  shortDescription: string
  description: string
  /** Products inside, with how many of each. */
  items: { productId: string; quantity: number }[]
  /** Paise. */
  price: number
  inStock: boolean
  photoId: string | null
  art: ArtName
  tone: Tone
  sortOrder: number
  archived: boolean
  createdAt: Date
  updatedAt: Date
}

/** Remembers where an address is, so a repeat customer costs no lookup. */
export interface GeoDoc {
  _id: string
  lat: number | null
  lng: number | null
  /** How closely the address was found. Missing on older entries. */
  precision?: 'address' | 'area' | 'pincode'
  state: string
  district: string
  expiresAt: Date
}

export type EnquiryDoc = PartyEnquiry & { createdAt: Date }

export interface SubscriberDoc {
  /** Lower-cased email address. */
  _id: string
  createdAt: Date
}

export interface AdminDoc {
  _id: string
  email: string
  role: 'owner'
  passwordHash: string
  /** Encrypted with APP_SECRET. Empty only for the local test account. */
  totpSecret: string
  /** The newest code time-step already used, so a code works once. */
  lastTotpStep: number
  createdAt: Date
}

export interface SessionDoc {
  /** SHA-256 of the cookie value; the value itself is never stored. */
  _id: string
  adminId: string
  expiresAt: Date
}

export interface RateDoc {
  _id: string
  count: number
  expiresAt: Date
}

export async function collections() {
  const db = await getDb()
  return {
    categories: db.collection<CategoryDoc>('categories'),
    products: db.collection<ProductDoc>('products'),
    photos: db.collection<PhotoDoc>('photos'),
    orders: db.collection<OrderDoc>('orders'),
    settings: db.collection<SettingsDoc>('settings'),
    coupons: db.collection<CouponDoc>('coupons'),
    hampers: db.collection<HamperDoc>('hampers'),
    geo: db.collection<GeoDoc>('geocache'),
    enquiries: db.collection<EnquiryDoc>('partyEnquiries'),
    subscribers: db.collection<SubscriberDoc>('subscribers'),
    admins: db.collection<AdminDoc>('admins'),
    sessions: db.collection<SessionDoc>('sessions'),
    rateLimits: db.collection<RateDoc>('rateLimits'),
  }
}
