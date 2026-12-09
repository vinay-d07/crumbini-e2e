import { z } from 'zod'
import { deliveryArea } from '@crumbini/core'
import { parseInput } from './errors'
import { collections } from './collections'

const DAY = 24 * 60 * 60 * 1000
const AGENT = 'MsCrumbiniStore/1.0'

async function getJson(url: string): Promise<unknown> {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(6000),
    })
    return response.ok ? await response.json() : null
  } catch {
    return null
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export interface Place {
  lat: number
  lng: number
}

async function nominatim(params: Record<string, string>): Promise<Place | null> {
  const query = new URLSearchParams({ format: 'jsonv2', countrycodes: 'in', limit: '1', ...params })
  const data = await getJson(`https://nominatim.openstreetmap.org/search?${query}`)
  const first = Array.isArray(data) ? (data[0] as { lat?: string; lon?: string } | undefined) : undefined
  const lat = Number(first?.lat)
  const lng = Number(first?.lon)
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null
}

/** How closely an address was found: the street, just the area, or only the pincode's centre. */
export type Precision = 'address' | 'area' | 'pincode'
export type Located = Place & { precision: Precision }

/** Greater Bengaluru, as west,north,east,south. Searches for Bengaluru addresses stay inside it. */
const BENGALURU_BOX = '77.35,13.25,77.85,12.70'

/** The key under which a geocoded address is remembered. */
export const addressKey = (address: string, city: string, pincode: string) =>
  `addr:${pincode}|${address}|${city}`.toLowerCase().replace(/\s+/g, ' ').slice(0, 400)

/**
 * Finds a delivery address on the map. Tries the full address, then the street and area
 * with the pincode, then the pincode alone, and says which one worked. Inside Bengaluru the
 * street searches are kept within the city, so a same-named place elsewhere cannot win.
 * OpenStreetMap allows one request per second.
 */
export async function geocodeAddress(
  address: string, city: string, pincode: string, options: { bengaluru?: boolean } = {},
): Promise<Located | null> {
  const key = addressKey(address, city, pincode)
  const { geo } = await collections()
  const cached = await geo.findOne({ _id: key })
  if (cached) {
    return cached.lat === null || cached.lng === null
      ? null
      : { lat: cached.lat, lng: cached.lng, precision: cached.precision ?? 'address' }
  }

  const within: Record<string, string> = options.bengaluru ? { viewbox: BENGALURU_BOX, bounded: '1' } : {}
  // The last two parts of an address are usually the area and landmark.
  const tail = address.split(/[,\n]/).map((p) => p.trim()).filter(Boolean).slice(-2).join(', ')
  const attempts: { params: Record<string, string>; precision: Precision }[] = [
    { params: { q: `${address}, ${city}, ${pincode}, India`, ...within }, precision: 'address' },
    ...(tail ? [{ params: { q: `${tail}, ${city}, ${pincode}, India`, ...within }, precision: 'area' as const }] : []),
    { params: { postalcode: pincode }, precision: 'pincode' },
  ]
  let found: Located | null = null
  // The storefront gives up after 15 s, so stop searching well before that.
  const started = Date.now()
  for (const [i, attempt] of attempts.entries()) {
    if (i > 0) {
      if (Date.now() - started > 8000) break
      await sleep(1100)
    }
    const place = await nominatim(attempt.params)
    if (place) {
      found = { ...place, precision: attempt.precision }
      break
    }
  }
  // A miss is remembered for an hour only, in case the service was down.
  await geo.updateOne(
    { _id: key },
    {
      $set: {
        lat: found?.lat ?? null, lng: found?.lng ?? null, precision: found?.precision, state: '', district: '',
        expiresAt: new Date(Date.now() + (found ? 30 * DAY : 60 * 60 * 1000)),
      },
    },
    { upsert: true },
  )
  return found
}

/** The rough centre of a pincode, enough to work out an India Post distance band. Null if not found. */
export async function geocodePincode(pincode: string): Promise<Place | null> {
  if (!/^[1-9]\d{5}$/.test(pincode)) return null
  const key = `pc:${pincode}`
  const { geo } = await collections()
  const cached = await geo.findOne({ _id: key })
  if (cached) return cached.lat === null || cached.lng === null ? null : { lat: cached.lat, lng: cached.lng }

  const place = await nominatim({ postalcode: pincode })
  await geo.updateOne(
    { _id: key },
    {
      $set: {
        lat: place?.lat ?? null, lng: place?.lng ?? null, state: '', district: '',
        expiresAt: new Date(Date.now() + (place ? 90 * DAY : 60 * 60 * 1000)),
      },
    },
    { upsert: true },
  )
  return place
}

export interface PincodeInfo {
  state: string
  district: string
}

/** State and district of a pincode, from the free India Post pincode service. */
export async function lookupPincode(pincode: string): Promise<PincodeInfo | null> {
  if (!/^[1-9]\d{5}$/.test(pincode)) return null
  const key = `pin:${pincode}`
  const { geo } = await collections()
  const cached = await geo.findOne({ _id: key })
  if (cached) return cached.state ? { state: cached.state, district: cached.district } : null

  const data = await getJson(`https://api.postalpincode.in/pincode/${pincode}`)
  const office = Array.isArray(data)
    ? (data[0] as { Status?: string; PostOffice?: { State?: string; District?: string }[] } | undefined)?.PostOffice?.[0]
    : undefined
  const info = office?.State ? { state: office.State, district: office.District ?? '' } : null
  await geo.updateOne(
    { _id: key },
    {
      $set: {
        lat: null, lng: null, state: info?.state ?? '', district: info?.district ?? '',
        expiresAt: new Date(Date.now() + (info ? 90 * DAY : 60 * 60 * 1000)),
      },
    },
    { upsert: true },
  )
  return info
}

export type LocateResult = { found: true; lat: number; lng: number; precision: Precision } | { found: false }

/** Where on the map an address is, so the customer can check the pin and move it. */
export async function locateAddress(input: unknown): Promise<LocateResult> {
  const { address, city, pincode } = parseInput(
    z.object({ address: z.string().max(400), city: z.string().max(80), pincode: z.string().max(10) }),
    input,
  )
  const pin = pincode.trim()
  if (!/^[1-9]\d{5}$/.test(pin)) return { found: false }
  const place = await geocodeAddress(address.trim(), city.trim(), pin, { bengaluru: deliveryArea(pin) === 'local' })
  return place ? { found: true, ...place } : { found: false }
}
