import {
  deliveryArea, haversineKm, indiaPostFee, localDeliveryFee, postZone,
  formatMoney, type DeliveryMethod, type DeliveryQuote, type StoreSettings,
} from '@crumbini/core'
import { geocodeAddress, lookupPincode } from './geo'

export interface QuoteInput {
  method: DeliveryMethod
  pincode: string
  address: string
  city: string
  /** What the customer typed. Used if the pincode service does not know the pincode. */
  state: string
  weightGrams: number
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
    if (input.address.trim().length < 8) {
      return { method: 'porter', fee: 0, deliverable: false, km: null, zone: null, message: 'Add your address to see the delivery fee.' }
    }
    const place = await geocodeAddress(input.address, input.city, pincode)
    if (!place) {
      return {
        method: 'porter', fee: 0, deliverable: false, km: null, zone: null,
        message: 'We could not find that address on the map. Check the pincode or choose India Post.',
      }
    }
    const straight = haversineKm(settings.shop, place)
    const quote = localDeliveryFee(settings.localDelivery, straight)
    if (!quote.ok) {
      return {
        method: 'porter', fee: 0, deliverable: false, km: quote.km, zone: null,
        message: `Sorry, that is about ${quote.roadKm} km away and we deliver up to ${settings.localDelivery.maxKm} km. India Post can still bring it to you.`,
      }
    }
    return {
      method: 'porter', fee: quote.fee, deliverable: true, km: quote.km, zone: null,
      message: `About ${quote.roadKm} km from the kitchen: ${formatMoney(quote.fee)}.`,
    }
  }

  const info = await lookupPincode(pincode)
  const state = info?.state || input.state
  if (!state.trim()) {
    return { method: 'india_post', fee: 0, deliverable: false, km: null, zone: null, message: 'Add your state to see the postage.' }
  }
  const zone = postZone(settings.indiaPost, state, info?.district ?? input.city)
  const grams = Math.max(input.weightGrams, 1)
  const fee = indiaPostFee(settings.indiaPost, zone, grams)
  return {
    method: 'india_post', fee, deliverable: true, km: null, zone,
    message: `India Post for about ${(grams / 1000).toFixed(1)} kg: ${formatMoney(fee)}.`,
  }
}
