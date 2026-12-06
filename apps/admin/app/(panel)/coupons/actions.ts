'use server'

import { revalidatePath } from 'next/cache'
import { createCoupon, deleteCoupon, updateCoupon } from '@crumbini/db'
import { requireAdmin } from '@/lib/auth'
import { attempt, paise, text } from '@/lib/form'
import type { FormState } from '@/lib/form-state'

const blankIs0 = (value: string, convert: (v: string) => number) => (value.trim() === '' ? 0 : convert(value))

const readForm = (data: FormData) => ({
  code: text(data, 'code'),
  kind: text(data, 'kind'),
  percent: blankIs0(text(data, 'percent'), Number),
  maxDiscount: blankIs0(text(data, 'maxDiscount'), paise),
  minOrder: blankIs0(text(data, 'minOrder'), paise),
  expiresAt: text(data, 'expiresAt'),
  usageLimit: blankIs0(text(data, 'usageLimit'), (v) => (/^\d{1,7}$/.test(v.trim()) ? Number(v) : NaN)),
  oncePerCustomer: data.has('oncePerCustomer'),
  active: data.has('active'),
})

async function run(work: () => Promise<void>, done: string): Promise<FormState> {
  await requireAdmin()
  const state = await attempt(work, done)
  revalidatePath('/coupons')
  return state
}

export async function saveCoupon(code: string | null, _previous: FormState, data: FormData): Promise<FormState> {
  return run(() => (code ? updateCoupon(code, readForm(data)) : createCoupon(readForm(data))), code ? 'Saved.' : 'Coupon added.')
}

export async function removeCoupon(code: string): Promise<FormState> {
  return run(() => deleteCoupon(code), '')
}
