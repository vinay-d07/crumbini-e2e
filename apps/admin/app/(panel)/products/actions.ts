'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import {
  InputError, createProduct, deleteProduct, savePhoto, setProductArchived, setProductInStock, setProductPhoto, updateProduct,
  type ProductInput,
} from '@crumbini/db'
import { requireAdmin } from '@/lib/auth'
import { attempt, list, paise, text, wholeNumber } from '@/lib/form'
import type { FormState } from '@/lib/form-state'
import { preparePhoto } from '@/lib/photo'

function options(raw: string): ProductInput['options'] {
  try {
    const groups = JSON.parse(raw) as {
      id: string; name: string; choices: { id: string; label: string; delta: string }[]
    }[]
    return groups.map((group) => ({
      id: String(group.id),
      name: String(group.name),
      choices: group.choices.map((choice) => {
        const priceDelta = paise(String(choice.delta || '0'))
        if (Number.isNaN(priceDelta)) {
          const message = 'Enter each extra price in rupees, such as 250 or 0.'
          throw new InputError(message, { options: message })
        }
        return { id: String(choice.id), label: String(choice.label), priceDelta }
      }),
    }))
  } catch (error) {
    if (error instanceof InputError) throw error
    throw new InputError('The choices could not be read. Reload the page and try again.')
  }
}

function readForm(data: FormData): ProductInput {
  return {
    name: text(data, 'name'),
    category: text(data, 'category'),
    price: paise(text(data, 'price')),
    shortDescription: text(data, 'shortDescription'),
    description: text(data, 'description'),
    tags: list(data, 'tags'),
    allergens: list(data, 'allergens'),
    weight: text(data, 'weight'),
    weightGrams: wholeNumber(data, 'weightGrams'),
    isBestseller: data.has('isBestseller'),
    isNew: data.has('isNew'),
    eggType: text(data, 'eggType') as ProductInput['eggType'],
    egglessExtra: text(data, 'egglessExtra').trim() === '' ? 0 : paise(text(data, 'egglessExtra')),
    inStock: data.has('inStock'),
    postable: data.has('postable'),
    vehicle: text(data, 'vehicle') as ProductInput['vehicle'],
    leadTimeDays: wholeNumber(data, 'leadTimeDays'),
    sortOrder: wholeNumber(data, 'sortOrder'),
    options: options(text(data, 'options')),
    art: text(data, 'art') as ProductInput['art'],
    tone: text(data, 'tone') as ProductInput['tone'],
  }
}

/** Creates a product when "id" is null, otherwise updates it. */
export async function saveProduct(id: string | null, _previous: FormState, data: FormData): Promise<FormState> {
  await requireAdmin()
  const state = await attempt(async () => {
    const input = readForm(data)
    // The photo is checked first, so a bad file leaves nothing half-saved.
    const file = data.get('photo')
    const photo = file instanceof File && file.size > 0 ? await preparePhoto(file) : null

    const productId = id ?? (await createProduct(input))
    if (id) await updateProduct(id, input)
    if (photo) await setProductPhoto(productId, await savePhoto(photo, 'image/webp'))
    else if (data.has('removePhoto')) await setProductPhoto(productId, null)
  }, 'Saved.')
  if (state.error) return state
  revalidatePath('/', 'layout')
  const name = text(data, 'name').trim()
  redirect(`/products?done=${encodeURIComponent(id ? `${name} saved.` : `${name} added to the menu.`)}`)
}

export async function changeStock(id: string, name: string, inStock: boolean): Promise<FormState> {
  await requireAdmin()
  const state = await attempt(() => setProductInStock(id, inStock), inStock ? `${name} is back in stock.` : `${name} is marked sold out.`)
  revalidatePath('/', 'layout')
  return state
}

export async function changeArchived(id: string, name: string, archived: boolean): Promise<FormState> {
  await requireAdmin()
  const state = await attempt(() => setProductArchived(id, archived), archived ? `${name} archived.` : `${name} is back on the menu.`)
  revalidatePath('/', 'layout')
  return state
}

/** Deletes a product for good. From its edit page, goes back to the list afterwards. */
export async function removeProduct(id: string, backToList: boolean): Promise<FormState> {
  await requireAdmin()
  let name = ''
  const state = await attempt(async () => { name = await deleteProduct(id) }, 'Deleted.')
  if (state.error) return state
  revalidatePath('/', 'layout')
  if (backToList) redirect(`/products?done=${encodeURIComponent(`${name} deleted.`)}`)
  return { done: `${name} deleted.` }
}
