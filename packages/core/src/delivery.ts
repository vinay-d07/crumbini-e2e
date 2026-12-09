import type {
  Courier, DeliveryArea, DeliveryMethod, IndiaPostConfig, LocalDeliveryConfig, PostZone, PricingSettings,
  StoreSettings,
} from './types'

/** Porter is offered for these pincodes. Add outer areas here if the kitchen covers them. */
const BENGALURU_PINCODE = /^560\d{3}$/

export const DEFAULT_WEIGHT_GRAMS = 500

export function deliveryArea(pincode: string): DeliveryArea {
  return BENGALURU_PINCODE.test(pincode.trim()) ? 'local' : 'outstation'
}

/** India Post inside Bengaluru is still a posted parcel: no date or slot. */
export function areaFor(pincode: string, method: DeliveryMethod): DeliveryArea {
  return method === 'porter' && deliveryArea(pincode) === 'local' ? 'local' : 'outstation'
}

export const COURIER_LABELS: Record<Courier, string> = { porter: 'Porter', india_post: 'India Post' }

/** Porter works only inside Bengaluru; India Post works everywhere. */
export function couriersFor(area: DeliveryArea): Courier[] {
  return area === 'local' ? ['porter', 'india_post'] : ['india_post']
}

/** The delivery fee depends on the address, because the courier is chosen later. */
export function pricingFor(settings: StoreSettings, area: DeliveryArea): PricingSettings {
  const delivery = area === 'local' ? settings : settings.outstation
  return {
    deliveryFee: delivery.deliveryFee,
    freeDeliveryAbove: delivery.freeDeliveryAbove,
    taxPercent: settings.taxPercent,
  }
}

/** Great-circle distance in km between two points. */
export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)))
}

export type LocalQuote =
  | { ok: true; fee: number; km: number; roadKm: number }
  | { ok: false; km: number; roadKm: number }

/** Base fare for the first km, then a rate for every started km after that. */
export function localDeliveryFee(config: LocalDeliveryConfig, straightKm: number): LocalQuote {
  const roadKm = Math.round(straightKm * config.roadFactor * 10) / 10
  const km = Math.round(straightKm * 10) / 10
  if (roadKm > config.maxKm) return { ok: false, km, roadKm }
  const extra = Math.max(0, Math.ceil(roadKm - config.baseKm))
  return { ok: true, fee: config.baseFee + extra * config.perKm, km, roadKm }
}

/** Upper limit in straight-line km of each India Post band. Beyond the last one is 'remote'. */
export const POST_ZONE_KM = { near: 200, mid: 1000, far: 2000 } as const

/** Which India Post price band a straight-line distance from the kitchen falls in. */
export function postZone(straightKm: number): PostZone {
  if (straightKm <= POST_ZONE_KM.near) return 'near'
  if (straightKm <= POST_ZONE_KM.mid) return 'mid'
  return straightKm <= POST_ZONE_KM.far ? 'far' : 'remote'
}

/** Used only when the destination cannot be found on the map: the home state is near, anything else is far. */
export function postZoneFromState(config: IndiaPostConfig, state: string): PostZone {
  return state.trim().toLowerCase() === config.homeState.trim().toLowerCase() ? 'near' : 'far'
}

export function indiaPostFee(config: IndiaPostConfig, zone: PostZone, grams: number): number {
  const slabs = [...config.slabs[zone]].sort((a, b) => a.upToGrams - b.upToGrams)
  const fit = slabs.find((s) => grams <= s.upToGrams)
  let fee: number
  if (fit) fee = fit.fee
  else {
    const last = slabs[slabs.length - 1]
    if (!last) return config.packingFee
    const extraBlocks = Math.ceil((grams - last.upToGrams) / 500)
    fee = last.fee + extraBlocks * config.extraPer500g[zone]
  }
  return fee + config.packingFee
}

/** Total weight of a bag in grams, whatever the products. */
export function bagWeightGrams(
  lines: readonly { quantity: number; weightGrams?: number }[],
): number {
  return lines.reduce((sum, l) => sum + l.quantity * (l.weightGrams ?? DEFAULT_WEIGHT_GRAMS), 0)
}

/** What the customer is told about the delivery price and how far away they are. */
export interface DeliveryQuote {
  method: DeliveryMethod
  /** Paise. Zero when the address cannot be served. */
  fee: number
  deliverable: boolean
  /** Straight-line km from the kitchen. Null if the place could not be found. */
  km: number | null
  zone: PostZone | null
  message: string
  /** The point the Porter fee was worked out from. */
  pin?: { lat: number; lng: number } | null
  /** "pin" when the customer placed it, "address" when it was guessed from the typed address. */
  source?: 'pin' | 'address'
}

/** A usable map point: real numbers on Earth. Whether it is near enough is the distance rule's job. */
export function isMapPoint(lat: unknown, lng: unknown): lat is number {
  return typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng) &&
    Math.abs(lat) <= 90 && Math.abs(lng) <= 180
}
