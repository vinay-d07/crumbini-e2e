import {
  deliveryArea, haversineKm, isMapPoint, indiaPostFee, localDeliveryFee, postZone, postZoneFromState,
  formatMoney, type DeliveryMethod, type DeliveryQuote, type PostZone, type StoreSettings,
} from '@crumbini/core'
import { geocodeAddress, geocodePincode, lookupPincode } from './geo'

export interface QuoteInput {
  method: DeliveryMethod
  pincode: string
  address: string
  city: string
  /** What the customer typed. Used if the pincode service does not know the pincode. */
  state: string
  weightGrams: number
  /** Where the customer put the pin on the map. Used for Porter instead of guessing from the address. */
  lat?: number | null
  lng?: number | null
}

/** Works out the delivery fee for an address. Never throws: a failure is a message. */
export async function quoteDelivery(input: QuoteInput, settings: StoreSettings): Promise<DeliveryQuote> {
  const pincode = input.pincode.trim()
  if (!/^[1-9]\d{5}$/.test(pincode)) {
    return { method: input.method, fee: 0, deliverable: false, km: null, zone: null, message: 'Enter a 6-digit pincode to see the delivery fee.' }
  }

  if (input.method === 'porter') {
    if (deliveryArea(pincode) !== 'local') {
      return {
        method: 'porter', fee: 0, deliverable: false, km: null, zone: null,
        message: 'Porter delivery is only for Bengaluru. Choose India Post for this address.',
      }
    }
    const pinned = isMapPoint(input.lat, input.lng)
    if (!pinned && input.address.trim().length < 8) {
      return { method: 'porter', fee: 0, deliverable: false, km: null, zone: null, message: 'Add your address to see the delivery fee.' }
    }
    // The customer's own pin beats any guess from the typed address.
    let place: { lat: number; lng: number; precision?: string } | null
    try {
      place = pinned
        ? { lat: input.lat as number, lng: input.lng as number }
        : await geocodeAddress(input.address, input.city, pincode, { bengaluru: true })
    } catch (error) {
      console.error('Address lookup failed:', error)
      return {
        method: 'porter', fee: 0, deliverable: false, km: null, zone: null,
        message: 'The address search is not answering right now. Place the pin on the map yourself.',
      }
    }
    if (!place) {
      return {
        method: 'porter', fee: 0, deliverable: false, km: null, zone: null,
        message: 'We could not find that address on the map. Place the pin yourself, or choose India Post.',
      }
    }
    const source = pinned ? 'pin' : 'address'
    const point = { lat: place.lat, lng: place.lng }
    const rough = place.precision === 'pincode'
    const straight = haversineKm(settings.shop, place)
    const quote = localDeliveryFee(settings.localDelivery, straight)
    if (!quote.ok) {
      return {
        method: 'porter', fee: 0, deliverable: false, km: quote.km, zone: null, pin: point, source,
        message: `Sorry, that is about ${quote.roadKm} km away and we deliver up to ${settings.localDelivery.maxKm} km. India Post can still bring it to you.`,
      }
    }
    return {
      method: 'porter', fee: quote.fee, deliverable: true, km: quote.km, zone: null, pin: point, source,
      message: `About ${quote.roadKm} km from the kitchen: ${formatMoney(quote.fee)}.${rough ? ' This is estimated from your pincode, so place the pin on the map for an exact fee.' : ''}`,
    }
  }

  // The price band comes from how far the parcel travels. If the pincode cannot be placed on the map,
  // guess from the state instead.
  const place = await geocodePincode(pincode)
  let zone: PostZone
  let km: number | null = null
  if (place) {
    km = Math.round(haversineKm(settings.shop, place))
    zone = postZone(km)
  } else {
    const info = await lookupPincode(pincode)
    const state = info?.state || input.state
    if (!state.trim()) {
      return { method: 'india_post', fee: 0, deliverable: false, km: null, zone: null, message: 'Add your state to see the postage.' }
    }
    zone = postZoneFromState(settings.indiaPost, state)
  }
  const grams = Math.max(input.weightGrams, 1)
  const fee = indiaPostFee(settings.indiaPost, zone, grams)
  return {
    method: 'india_post', fee, deliverable: true, km, zone,
    message: `India Post${km === null ? '' : `, about ${km} km`}, for about ${(grams / 1000).toFixed(1)} kg: ${formatMoney(fee)}.`,
  }
}
