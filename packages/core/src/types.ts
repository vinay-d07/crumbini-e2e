export type ArtName =
  | 'cupcake' | 'grumpy' | 'kiss' | 'laugh' | 'munch'
  | 'shades' | 'shush' | 'treat' | 'whisk' | 'wink'

/** Background behind mascot art when there is no photo. */
export type Tone = 'pink' | 'rose' | 'checker' | 'cocoa'

export type CategoryId = string

/** Where an order is going: inside Bengaluru, or anywhere else in India. */
export type DeliveryArea = 'local' | 'outstation'

export type Courier = 'porter' | 'india_post'

/** What can carry a product. */
export type Vehicle = 'bike' | 'car'

/** Made with egg, made without, or either way, chosen by the customer. */
export type EggType = 'egg' | 'eggless' | 'both'

export interface Category {
  id: CategoryId
  name: string
  blurb: string
  art: ArtName
  tone: Tone
}

export interface OptionChoice {
  id: string
  label: string
  /** Paise added to the base price. */
  priceDelta: number
}

export interface ProductOption {
  id: string
  name: string
  choices: OptionChoice[]
}

export interface Product {
  id: string
  slug: string
  name: string
  category: CategoryId
  /** Paise. */
  price: number
  shortDescription: string
  description: string
  tags: string[]
  allergens: string[]
  weight: string
  isBestseller?: boolean
  isNew?: boolean
  /** Set when the product is only made eggless. Kept for older records; see eggType. */
  isEggless?: boolean
  /** Missing on older records: read it with eggTypeOf(). */
  eggType?: EggType
  inStock: boolean
  /** May be sent by India Post to addresses outside Bengaluru. */
  postable: boolean
  /** "car" when a two-wheeler cannot carry it. */
  vehicle: Vehicle
  /** Fewest days between ordering and delivery. */
  leadTimeDays: number
  options?: ProductOption[]
  /** Parcel weight for India Post pricing. Missing means DEFAULT_WEIGHT_GRAMS. */
  weightGrams?: number
  /** Set on gift hampers and combos: what is inside. */
  hamper?: { items: { name: string; quantity: number }[] }
  art: ArtName
  tone: Tone
  photo?: string
}

/** Chosen choice id for each option group id. */
export type Selections = Record<string, string>

export interface DeliverySlot {
  id: string
  /** 24-hour "HH:MM". */
  start: string
  end: string
}

export interface PricingSettings {
  /** Paise. */
  deliveryFee: number
  /** Paise. Delivery is free at or above this subtotal. */
  freeDeliveryAbove: number
  taxPercent: number
}

/** Porter-style pricing: a base fare covers the first few km, then each extra km costs more. */
export interface LocalDeliveryConfig {
  /** Paise charged for the first "baseKm". */
  baseFee: number
  baseKm: number
  /** Paise per extra km, rounded up. */
  perKm: number
  /** Farthest estimated road distance served directly. */
  maxKm: number
  /** Straight-line km times this approximates the road distance. */
  roadFactor: number
}

/** Distance bands from the kitchen, like Speed Post: up to 200 km, 1000 km, 2000 km, and beyond. */
export type PostZone = 'near' | 'mid' | 'far' | 'remote'

export interface IndiaPostConfig {
  /** Home state of the kitchen. Only used as a guess when the destination cannot be placed on the map. */
  homeState: string
  /** Paise for each zone and weight band. A parcel takes the first band that fits. */
  slabs: Record<PostZone, { upToGrams: number; fee: number }[]>
  /** Paise per extra 500 g beyond the last band. */
  extraPer500g: Record<PostZone, number>
  /** Paise added for packing, whatever the zone. */
  packingFee: number
}

export interface ShopLocation {
  lat: number
  lng: number
  address: string
}

export interface StoreClosed {
  closed: boolean
  message: string
}

/** The flat pricing fields apply inside Bengaluru. */
export interface StoreSettings extends PricingSettings {
  shop: ShopLocation
  localDelivery: LocalDeliveryConfig
  indiaPost: IndiaPostConfig
  storeClosed: StoreClosed
  outstation: { deliveryFee: number; freeDeliveryAbove: number }
  codEnabled: boolean
  cities: string[]
  slots: DeliverySlot[]
  /** How far ahead a delivery date may be picked, counted in Asia/Kolkata days. */
  preorderWindow: { minDaysAhead: number; maxDaysAhead: number }
  contact: {
    phone: string
    /** Digits only, with country code. */
    whatsapp: string
    email: string
    /** Handle without the "@". */
    instagram: string
  }
}

export interface Totals {
  subtotal: number
  discount: number
  delivery: number
  tax: number
  /** Paise added or removed so the total is a whole rupee. */
  rounding: number
  total: number
}

/** Customers pay by scanning the shop's UPI QR code. */
export type PaymentMethod = 'upi' | 'card' | 'cod'

export type PaymentStatus = 'awaiting_verification' | 'verified'

/** How the parcel travels. Chosen by the customer, changeable by staff. */
export type DeliveryMethod = 'porter' | 'india_post'

export type OrderStatus =
  | 'placed' | 'baking' | 'packed' | 'out_for_delivery' | 'delivered' | 'cancelled'

export interface OrderLine {
  productId: string
  slug: string
  name: string
  selectionLabel: string
  quantity: number
  unitPrice: number
  art: ArtName
  tone: Tone
  photo?: string
  vehicle: Vehicle
  postable: boolean
}

export interface Delivery {
  /** Chosen by the kitchen after the order arrives. */
  courier: Courier | null
  /** Porter's tracking link. Empty until booked. */
  trackingUrl: string
  /** India Post consignment number. Empty until posted. */
  consignmentNumber: string
}

export interface Order {
  id: string
  /** ISO timestamp. */
  createdAt: string
  status: OrderStatus
  area: DeliveryArea
  customer: { name: string; phone: string; email: string }
  /** District and country are missing on orders placed before they were asked. */
  address: { line: string; city: string; district?: string; state: string; pincode: string; country?: string }
  /** Null for posted orders, which have no delivery date or time. */
  slot: { date: string; slotId: string; start: string; end: string } | null
  note: string
  payment: PaymentMethod
  paymentStatus: PaymentStatus
  /** Bank reference the customer typed. Empty if they skipped it. */
  utr: string
  /** Straight-line distance from the kitchen, for Porter orders. */
  distanceKm: number | null
  /** Where the customer put the pin on the map, for Porter orders. */
  pin?: { lat: number; lng: number } | null
  coupon: string
  lines: OrderLine[]
  totals: Totals
  delivery: Delivery
}
