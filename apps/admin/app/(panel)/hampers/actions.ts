'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import {
  InputError, createHamper, listProducts, savePhoto, setHamperArchived, setHamperInStock, setHamperPhoto, updateHamper,
  type HamperInput,
} from '@crumbini/db'
import { requireAdmin } from '@/lib/auth'
import { attempt, paise, text, wholeNumber } from '@/lib/form'
import type { FormState } from '@/lib/form-state'
import { preparePhoto } from '@/lib/photo'

async function readForm(data: FormData): Promise<HamperInput> {
  const items = (await listProducts()).flatMap((p) => {
    const raw = text(data, `qty-${p._id}`).trim()
    if (raw === '' || raw === '0') return []
    const quantity = /^\d{1,2}$/.test(raw) ? Number(raw) : NaN
    if (Number.isNaN(quantity)) throw new InputError(`Use a whole number for ${p.name}.`, { items: `Use a whole number for ${p.name}.` })
    return [{ productId: p._id, quantity }]
  })
  const price = text(data, 'price').trim()
  const discount = text(data, 'discountPercent').trim()
  return {
    name: text(data, 'name'),
    shortDescription: text(data, 'shortDescription'),
    description: text(data, 'description'),
    items,
    price: price === '' ? null : paise(price),
    discountPercent: discount === '' ? 0 : wholeNumber(data, 'discountPercent'),
    inStock: data.has('inStock'),
    sortOrder: wholeNumber(data, 'sortOrder'),
    art: text(data, 'art') as HamperInput['art'],
    tone: text(data, 'tone') as HamperInput['tone'],
  }
}

export async function saveHamper(id: string | null, _previous: FormState, data: FormData): Promise<FormState> {
  await requireAdmin()
  const state = await attempt(async () => {
    const input = await readForm(data)
    const file = data.get('photo')
    const photo = file instanceof File && file.size > 0 ? await preparePhoto(file) : null
    const hamperId = id ?? (await createHamper(input))
    if (id) await updateHamper(id, input)
    if (photo) await setHamperPhoto(hamperId, await savePhoto(photo, 'image/webp'))
    else if (data.has('removePhoto')) await setHamperPhoto(hamperId, null)
  }, 'Saved.')
  if (state.error) return state
  revalidatePath('/', 'layout')
  redirect('/hampers')
}

async function run(work: () => Promise<void>): Promise<FormState> {
  await requireAdmin()
  const state = await attempt(work, '')
  revalidatePath('/', 'layout')
  return state
}

export async function changeHamperStock(id: string, inStock: boolean): Promise<FormState> {
  return run(() => setHamperInStock(id, inStock))
}

export async function changeHamperArchived(id: string, archived: boolean): Promise<FormState> {
  return run(() => setHamperArchived(id, archived))
}
