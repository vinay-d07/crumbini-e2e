'use server'

import { revalidatePath } from 'next/cache'
import { saveDeliverySettings, saveIndiaPostSettings, setStoreClosed } from '@crumbini/db'
import { requireAdmin } from '@/lib/auth'
import { attempt, decimal, paise, text, wholeNumber } from '@/lib/form'
import type { FormState } from '@/lib/form-state'

async function run(work: () => Promise<void>, done: string): Promise<FormState> {
  await requireAdmin()
  const state = await attempt(work, done)
  revalidatePath('/', 'layout')
  return state
}

export async function saveClosed(_previous: FormState, data: FormData): Promise<FormState> {
  return run(
    () => setStoreClosed({ closed: data.has('closed'), message: text(data, 'message') }),
    data.has('closed') ? 'The shop now shows as closed.' : 'The shop is open.',
  )
}

export async function saveDelivery(_previous: FormState, data: FormData): Promise<FormState> {
  return run(() => saveDeliverySettings({
    baseFee: paise(text(data, 'baseFee')),
    baseKm: decimal(data, 'baseKm'),
    perKm: paise(text(data, 'perKm')),
    maxKm: decimal(data, 'maxKm'),
    roadFactor: decimal(data, 'roadFactor'),
    freeDeliveryAbove: paise(text(data, 'freeDeliveryAbove')),
    outstationFreeAbove: paise(text(data, 'outstationFreeAbove')),
    shopLat: decimal(data, 'shopLat'),
    shopLng: decimal(data, 'shopLng'),
  }), 'Delivery settings saved.')
}

const ZONES = ['near', 'mid', 'far', 'remote'] as const

export async function saveIndiaPost(_previous: FormState, data: FormData): Promise<FormState> {
  const bands = (zone: string) => [0, 1, 2].map((i) => ({
    upToGrams: wholeNumber(data, `${zone}-${i}-grams`),
    fee: paise(text(data, `${zone}-${i}-fee`)),
  }))
  return run(() => saveIndiaPostSettings({
    slabs: { near: bands('near'), mid: bands('mid'), far: bands('far'), remote: bands('remote') },
    extraPer500g: Object.fromEntries(ZONES.map((z) => [z, paise(text(data, `${z}-extra`))])),
    packingFee: paise(text(data, 'packingFee')),
  }), 'India Post rates saved.')
}
