'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import {
  InputError, createHamper, savePhoto, setHamperArchived, setHamperInStock, setHamperPhoto, updateHamper,
  type HamperInput,
} from '@crumbini/db'
import { requireAdmin } from '@/lib/auth'
import { attempt, paise, text, wholeNumber } from '@/lib/form'
import type { FormState } from '@/lib/form-state'
import { preparePhoto } from '@/lib/photo'

function readItems(raw: string): HamperInput['items'] {
  let list: { productId?: unknown; quantity?: unknown }[]
  try {
    list = JSON.parse(raw) as typeof list
    if (!Array.isArray(list)) throw new Error('not a list')
  } catch {
    throw new InputError('The products could not be read. Reload the page and try again.')
  }
  return list.map((item) => {
    const quantity = String(item.quantity ?? '').trim()
    if (!/^\d{1,2}$/.test(quantity) || quantity === '0' || quantity === '00') {
      const message = 'Use a whole number of at least 1 for every product.'
      throw new InputError(message, { items: message })
    }
    return { productId: String(item.productId ?? ''), quantity: Number(quantity) }
  })
}

function readForm(data: FormData): HamperInput {
  const price = text(data, 'price').trim()
  if (!price) throw new InputError('Set the hamper price.', { price: 'Set the price customers pay for the hamper.' })
  return {
    name: text(data, 'name'),
    shortDescription: text(data, 'shortDescription'),
    description: text(data, 'description'),
    items: readItems(text(data, 'items')),
    price: paise(price),
    discountPercent: 0,
    inStock: data.has('inStock'),
    sortOrder: wholeNumber(data, 'sortOrder'),
    art: text(data, 'art') as HamperInput['art'],
    tone: text(data, 'tone') as HamperInput['tone'],
  }
}

export async function saveHamper(id: string | null, _previous: FormState, data: FormData): Promise<FormState> {
  await requireAdmin()
  const state = await attempt(async () => {
    const input = readForm(data)
    const file = data.get('photo')
    const photo = file instanceof File && file.size > 0 ? await preparePhoto(file) : null
    const hamperId = id ?? (await createHamper(input))
    if (id) await updateHamper(id, input)
    if (photo) await setHamperPhoto(hamperId, await savePhoto(photo, 'image/webp'))
    else if (data.has('removePhoto')) await setHamperPhoto(hamperId, null)
  }, 'Saved.')
  if (state.error) return state
  revalidatePath('/', 'layout')
  const name = text(data, 'name').trim()
  redirect(`/hampers?done=${encodeURIComponent(id ? `${name} saved.` : `${name} added to the menu.`)}`)
}

async function run(work: () => Promise<void>, done: string): Promise<FormState> {
  await requireAdmin()
  const state = await attempt(work, done)
  revalidatePath('/', 'layout')
  return state
}

export async function changeHamperStock(id: string, name: string, inStock: boolean): Promise<FormState> {
  return run(() => setHamperInStock(id, inStock), inStock ? `${name} is back in stock.` : `${name} is marked sold out.`)
}

export async function changeHamperArchived(id: string, name: string, archived: boolean): Promise<FormState> {
  return run(() => setHamperArchived(id, archived), archived ? `${name} archived.` : `${name} is back on the menu.`)
}
