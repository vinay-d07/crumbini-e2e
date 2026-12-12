import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { DEFAULT_WEIGHT_GRAMS, eggTypeOf, type Product } from '@crumbini/core'
import { ART_NAMES, TONES, slugify } from './catalog'
import { collections, type HamperDoc, type ProductDoc } from './collections'
import { InputError, isDuplicate, parseInput } from './errors'

export const HAMPER_CATEGORY = 'hampers'
/** Weight of the box and filler, added to the products inside. */
const PACKING_GRAMS = 200

const text = (max: number, what: string) =>
  z.string().trim().max(max, `Keep the ${what} under ${max} characters.`)

export const hamperInputSchema = z.object({
  name: text(80, 'name').min(2, 'Add the hamper name.'),
  shortDescription: text(160, 'short description').min(1, 'Add a short description.'),
  description: text(2000, 'description').min(1, 'Add a description.'),
  items: z.array(z.object({
    productId: z.string().min(1).max(64),
    quantity: z.number().int().min(1).max(50),
  })).min(1, 'Add at least one product.').max(30, 'Use at most 30 products.'),
  /** Paise. Blank means "work it out from the products and the discount". */
  price: z.number('Enter the price in rupees, such as 999.').int().min(100, 'The price must be at least ₹1.').max(100_000_00, 'That price looks too high.').nullable(),
  discountPercent: z.number().int().min(0).max(90),
  inStock: z.boolean(),
  sortOrder: z.number('The order is a whole number, such as 10.').int().min(0).max(100_000),
  art: z.enum(ART_NAMES),
  tone: z.enum(TONES),
})

export type HamperInput = z.input<typeof hamperInputSchema>

async function readHamper(input: unknown) {
  const data = parseInput(hamperInputSchema, input)
  const { products } = await collections()
  const merged = new Map<string, number>()
  for (const item of data.items) merged.set(item.productId, (merged.get(item.productId) ?? 0) + item.quantity)
  const docs = await products.find({ _id: { $in: [...merged.keys()] } }).toArray()
  if (docs.length !== merged.size) throw new InputError('One of the products no longer exists.', { items: 'One of the products no longer exists.' })
  const items = [...merged].map(([productId, quantity]) => ({ productId, quantity }))
  const worth = items.reduce((sum, i) => sum + docs.find((d) => d._id === i.productId)!.price * i.quantity, 0)
  const price = data.price ?? Math.round(((worth * (100 - data.discountPercent)) / 100) / 100) * 100
  if (price < 100) throw new InputError('The price must be at least ₹1.', { price: 'The price must be at least ₹1.' })
  const { discountPercent: _d, price: _p, items: _i, ...rest } = data
  return { ...rest, items, price }
}

export async function listHampers(): Promise<HamperDoc[]> {
  const { hampers } = await collections()
  return hampers.find().sort({ sortOrder: 1, name: 1 }).toArray()
}

export async function getHamperDoc(id: string): Promise<HamperDoc | null> {
  const { hampers } = await collections()
  return hampers.findOne({ _id: id })
}

export async function createHamper(input: unknown): Promise<string> {
  const data = await readHamper(input)
  const { hampers } = await collections()
  const base = slugify(data.name) || 'hamper'
  const now = new Date()
  for (let attempt = 1; attempt <= 50; attempt++) {
    const id = randomUUID()
    try {
      await hampers.insertOne({
        _id: id, slug: attempt === 1 ? base : `${base}-${attempt}`, ...data, photoId: null,
        archived: false, createdAt: now, updatedAt: now,
      })
      return id
    } catch (error) {
      if (!isDuplicate(error, 'slug')) throw error
    }
  }
  throw new InputError('Choose a different hamper name.', { name: 'Choose a different hamper name.' })
}

export async function updateHamper(id: string, input: unknown): Promise<void> {
  const data = await readHamper(input)
  const { hampers } = await collections()
  const result = await hampers.updateOne({ _id: id }, { $set: { ...data, updatedAt: new Date() } })
  if (result.matchedCount === 0) throw new InputError('That hamper no longer exists.')
}

async function patchHamper(id: string, patch: Partial<Pick<HamperDoc, 'archived' | 'inStock' | 'photoId'>>) {
  const { hampers } = await collections()
  const result = await hampers.updateOne({ _id: id }, { $set: { ...patch, updatedAt: new Date() } })
  if (result.matchedCount === 0) throw new InputError('That hamper no longer exists.')
}

export const setHamperArchived = (id: string, archived: boolean) => patchHamper(id, { archived })
export const setHamperInStock = (id: string, inStock: boolean) => patchHamper(id, { inStock })
export const setHamperPhoto = (id: string, photoId: string | null) => patchHamper(id, { photoId })

/** A hamper as the shop sees it: one product that is made of others. */
export function hamperToProduct(doc: HamperDoc, products: readonly ProductDoc[]): Product {
  const parts = doc.items.map((item) => ({ item, product: products.find((p) => p._id === item.productId) }))
  const known = parts.flatMap((p) => (p.product ? [{ item: p.item, product: p.product }] : []))
  const complete = known.length === parts.length && known.every((p) => !p.product.archived && p.product.inStock)
  // A hamper has no egg choice of its own: it is eggless only when everything inside always is.
  const eggless = known.length > 0 && known.every((p) => eggTypeOf(p.product) === 'eggless')
  return {
    id: doc._id,
    slug: doc.slug,
    name: doc.name,
    category: HAMPER_CATEGORY,
    price: doc.price,
    shortDescription: doc.shortDescription,
    description: doc.description,
    tags: ['hamper', 'gift'],
    allergens: [...new Set(known.flatMap((p) => p.product.allergens))],
    weight: `${known.reduce((n, p) => n + p.item.quantity, 0)} treats`,
    isEggless: eggless,
    eggType: eggless ? 'eggless' : 'egg',
    inStock: doc.inStock && complete,
    postable: known.every((p) => p.product.postable),
    vehicle: known.some((p) => p.product.vehicle === 'car') ? 'car' : 'bike',
    leadTimeDays: known.reduce((most, p) => Math.max(most, p.product.leadTimeDays), 0),
    weightGrams: PACKING_GRAMS + known.reduce(
      (sum, p) => sum + p.item.quantity * (p.product.weightGrams ?? DEFAULT_WEIGHT_GRAMS), 0),
    hamper: { items: known.map((p) => ({ name: p.product.name, quantity: p.item.quantity })) },
    art: doc.art,
    tone: doc.tone,
    ...(doc.photoId ? { photo: `/photos/${doc.photoId}` } : {}),
  }
}
