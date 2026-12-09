import { z } from 'zod'
import { storeSettings, type StoreSettings } from '@crumbini/core'
import { collections, type SettingsDoc } from './collections'
import { InputError, parseInput } from './errors'

/** The built-in defaults, overridden by whatever the owner saved in the admin app. */
export async function getStoreSettings(): Promise<StoreSettings> {
  const { settings } = await collections()
  const doc = await settings.findOne({ _id: 'main' })
  if (!doc) return storeSettings
  const localDelivery = { ...storeSettings.localDelivery, ...doc.localDelivery }
  return {
    ...storeSettings,
    shop: { ...storeSettings.shop, ...doc.shop },
    storeClosed: { ...storeSettings.storeClosed, ...doc.storeClosed },
    localDelivery,
    // Rates saved before India Post moved to distance bands use the old zones: ignore them.
    indiaPost: doc.indiaPost && 'near' in doc.indiaPost.slabs
      ? { ...storeSettings.indiaPost, ...doc.indiaPost }
      : storeSettings.indiaPost,
    deliveryFee: localDelivery.baseFee,
    freeDeliveryAbove: doc.freeDeliveryAbove ?? storeSettings.freeDeliveryAbove,
    outstation: {
      ...storeSettings.outstation,
      freeDeliveryAbove: doc.outstationFreeAbove ?? storeSettings.outstation.freeDeliveryAbove,
    },
  }
}

async function patch(set: Partial<SettingsDoc>): Promise<void> {
  const { settings } = await collections()
  await settings.updateOne({ _id: 'main' }, { $set: { ...set, updatedAt: new Date() } }, { upsert: true })
}

const closedSchema = z.object({
  closed: z.boolean(),
  message: z.string().trim().max(200, 'Keep the message under 200 characters.'),
})

export async function setStoreClosed(input: unknown): Promise<void> {
  const data = parseInput(closedSchema, input)
  if (data.closed && !data.message) {
    throw new InputError('Add a message customers will see.', { message: 'Add a message customers will see.' })
  }
  await patch({ storeClosed: { closed: data.closed, message: data.message || storeSettings.storeClosed.message } })
}

const MAX_FEE = 5_000_00

const deliverySchema = z.object({
  baseFee: z.number('Enter the base fee.').int().min(0).max(MAX_FEE),
  baseKm: z.number('Enter the base distance.').min(0).max(50),
  perKm: z.number('Enter the rate per km.').int().min(0).max(MAX_FEE),
  maxKm: z.number('Enter the farthest distance.').min(1).max(100),
  roadFactor: z.number('Enter the road factor.').min(1, 'The road factor is at least 1.').max(3, 'The road factor is at most 3.'),
  freeDeliveryAbove: z.number('Enter the free-delivery amount.').int().min(0).max(100_000_00),
  outstationFreeAbove: z.number('Enter the free-delivery amount.').int().min(0).max(100_000_00),
  shopLat: z.number('Enter the latitude.').min(-90).max(90),
  shopLng: z.number('Enter the longitude.').min(-180).max(180),
})

export async function saveDeliverySettings(input: unknown): Promise<void> {
  const d = parseInput(deliverySchema, input)
  const current = await getStoreSettings()
  await patch({
    localDelivery: { baseFee: d.baseFee, baseKm: d.baseKm, perKm: d.perKm, maxKm: d.maxKm, roadFactor: d.roadFactor },
    freeDeliveryAbove: d.freeDeliveryAbove,
    outstationFreeAbove: d.outstationFreeAbove,
    shop: { ...current.shop, lat: d.shopLat, lng: d.shopLng },
  })
}

const band = z.object({
  upToGrams: z.number('Enter the weight.').int().min(1).max(30_000),
  fee: z.number('Enter the fee.').int().min(0).max(MAX_FEE),
})
const bands = z.array(band).length(3).refine(
  (list) => list.every((b, i) => i === 0 || b.upToGrams > list[i - 1]!.upToGrams),
  'Each weight must be more than the one before.',
)
const money = z.number('Enter an amount.').int().min(0).max(MAX_FEE)

const postSchema = z.object({
  slabs: z.object({ near: bands, mid: bands, far: bands, remote: bands }),
  extraPer500g: z.object({ near: money, mid: money, far: money, remote: money }),
  packingFee: money,
})

export async function saveIndiaPostSettings(input: unknown): Promise<void> {
  const d = parseInput(postSchema, input)
  const current = await getStoreSettings()
  await patch({ indiaPost: { ...current.indiaPost, ...d } })
}
