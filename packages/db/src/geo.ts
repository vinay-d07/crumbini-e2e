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

/**
 * Finds a delivery address on the map. Tries the full address, then the street and area
 * with the pincode, then the pincode alone. OpenStreetMap allows one request per second.
 */
/** The key under which a geocoded address is remembered. */
export const addressKey = (address: string, city: string, pincode: string) =>
  `addr:${pincode}|${address}|${city}`.toLowerCase().replace(/\s+/g, ' ').slice(0, 400)

export async function geocodeAddress(address: string, city: string, pincode: string): Promise<Place | null> {
  const key = addressKey(address, city, pincode)
  const { geo } = await collections()
  const cached = await geo.findOne({ _id: key })
  if (cached) return cached.lat === null || cached.lng === null ? null : { lat: cached.lat, lng: cached.lng }

  // The last two parts of an address are usually the area and landmark.
  const tail = address.split(/[,\n]/).map((p) => p.trim()).filter(Boolean).slice(-2).join(', ')
  const attempts: Record<string, string>[] = [
    { q: `${address}, ${city}, ${pincode}, India` },
    ...(tail ? [{ q: `${tail}, ${city}, ${pincode}, India` }] : []),
    { postalcode: pincode },
  ]
  let place: Place | null = null
  for (const [i, attempt] of attempts.entries()) {
    if (i > 0) await sleep(1100)
    place = await nominatim(attempt)
    if (place) break
  }
  // A miss is remembered for an hour only, in case the service was down.
  await geo.updateOne(
    { _id: key },
    {
      $set: {
        lat: place?.lat ?? null, lng: place?.lng ?? null, state: '', district: '',
        expiresAt: new Date(Date.now() + (place ? 30 * DAY : 60 * 60 * 1000)),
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
