import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { EGG_GROUP_ID, eggOption, eggTypeOf, type ArtName, type Category, type Product, type ProductOption, type Tone } from '@crumbini/core'
import { collections, type CategoryDoc, type ProductDoc } from './collections'
import { InputError, isDuplicate, parseInput } from './errors'

export const ART_NAMES = [
  'cupcake', 'grumpy', 'kiss', 'laugh', 'munch', 'shades', 'shush', 'treat', 'whisk', 'wink',
] as const satisfies readonly ArtName[]

export const TONES = ['pink', 'rose', 'checker', 'cocoa'] as const satisfies readonly Tone[]

/** Paise. One lakh rupees: far above any bake, low enough to catch a slipped digit. */
const MAX_PRICE = 100_000_00

export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/½/g, 'half')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

const text = (max: number, what: string) =>
  z.string().trim().max(max, `Keep the ${what} under ${max} characters.`)

const words = (what: string) =>
  z.array(text(40, what).min(1)).max(20, `Use at most 20 ${what} entries.`)

const choiceSchema = z.object({
  id: z.string().max(40).default(''),
  label: text(40, 'choice name').min(1, 'Name every choice.'),
  priceDelta: z.number().int().min(-MAX_PRICE).max(MAX_PRICE),
})

const optionSchema = z.object({
  id: z.string().max(40).default(''),
  name: text(40, 'option name').min(1, 'Name every option group.'),
  choices: z.array(choiceSchema).min(1, 'Give each option group a choice.').max(12, 'Use at most 12 choices.'),
})

export const productInputSchema = z.object({
  name: text(80, 'name').min(2, 'Add the product name.'),
  category: z.string().min(1, 'Choose a category.'),
  price: z.number('Enter a price in rupees.').int()
    .min(100, 'The price must be at least ₹1.').max(MAX_PRICE, 'That price looks too high.'),
  shortDescription: text(160, 'short description').min(1, 'Add a short description.'),
  description: text(2000, 'description').min(1, 'Add a description.'),
  tags: words('tag'),
  allergens: words('allergen').min(1, 'List the allergens.'),
  weight: text(40, 'weight').min(1, 'Add the weight or pack size.'),
  weightGrams: z.number('Enter the weight in grams.').int().min(1).max(30_000).default(500),
  isBestseller: z.boolean(),
  isNew: z.boolean(),
  /** Older callers send only "isEggless"; "eggType" wins when both are given. */
  isEggless: z.boolean().optional(),
  eggType: z.enum(['egg', 'eggless', 'both']).optional(),
  /** Paise added for the eggless version when the customer chooses. */
  egglessExtra: z.number('Enter the eggless extra in rupees, such as 50 or 0.').int().min(0).max(MAX_PRICE).default(0),
  inStock: z.boolean(),
  postable: z.boolean(),
  vehicle: z.enum(['bike', 'car']),
  leadTimeDays: z.number().int('Lead time is a whole number of days.').min(0).max(60, 'Lead time is at most 60 days.'),
  sortOrder: z.number().int('The order is a whole number.').min(0).max(100_000),
  options: z.array(optionSchema).max(5, 'Use at most 5 option groups.'),
  art: z.enum(ART_NAMES),
  tone: z.enum(TONES),
})

export type ProductInput = z.input<typeof productInputSchema>

export const categoryInputSchema = z.object({
  name: text(40, 'name').min(2, 'Add the category name.'),
  blurb: text(80, 'blurb').min(1, 'Add a short line about it.'),
  art: z.enum(ART_NAMES),
  tone: z.enum(TONES),
  sortOrder: z.number().int('The order is a whole number.').min(0).max(100_000),
})

export type CategoryInput = z.input<typeof categoryInputSchema>

/** Keeps existing ids, so saved bags still match, and makes ids for new entries. */
function withIds(options: z.output<typeof optionSchema>[], reserved: readonly string[] = []): ProductOption[] {
  const unique = (wanted: string, taken: Set<string>) => {
    const base = wanted || 'choice'
    let id = base
    for (let n = 2; taken.has(id); n++) id = `${base}-${n}`
    taken.add(id)
    return id
  }
  const groupIds = new Set<string>(reserved)
  return options.map((group) => {
    const choiceIds = new Set<string>()
    return {
      id: unique(group.id || slugify(group.name), groupIds),
      name: group.name,
      choices: group.choices.map((choice) => ({
        id: unique(choice.id || slugify(choice.label), choiceIds),
        label: choice.label,
        priceDelta: choice.priceDelta,
      })),
    }
  })
}

async function readProduct(input: unknown) {
  const { egglessExtra, ...data } = parseInput(productInputSchema, input)
  const eggType = data.eggType ?? (data.isEggless ? 'eggless' : 'egg')
  // The egg choice group is built here from the setting, never typed in by hand.
  const own = withIds(data.options.filter((group) => group.id !== EGG_GROUP_ID), [EGG_GROUP_ID])
  const options = eggType === 'both' ? [eggOption(egglessExtra), ...own] : own
  if (options.length > 5) throw new InputError('Use at most 5 option groups.', { options: 'Use at most 5 option groups.' })
  // The cheapest combination of choices must still cost something.
  const lowest = options.reduce(
    (sum, group) => sum + Math.min(...group.choices.map((c) => c.priceDelta)),
    data.price,
  )
  if (lowest < 100) {
    throw new InputError('Some choices would make the price less than ₹1.', {
      options: 'Some choices would make the price less than ₹1.',
    })
  }
  const { categories } = await collections()
  if (!(await categories.findOne({ _id: data.category }))) {
    throw new InputError('Choose a category.', { category: 'Choose a category.' })
  }
  return { ...data, eggType, isEggless: eggType === 'eggless', options }
}

export function toProduct(doc: ProductDoc): Product {
  const {
    _id, photoId, sortOrder: _sort, archived: _archived, createdAt: _created, updatedAt: _updated, ...rest
  } = doc
  return { id: _id, ...rest, eggType: eggTypeOf(rest), ...(photoId ? { photo: `/photos/${photoId}` } : {}) }
}

export function toCategory({ _id, name, blurb, art, tone }: CategoryDoc): Category {
  return { id: _id, name, blurb, art, tone }
}

export async function listCategories(): Promise<CategoryDoc[]> {
  const { categories } = await collections()
  return categories.find().sort({ sortOrder: 1, name: 1 }).toArray()
}

export async function listProducts(): Promise<ProductDoc[]> {
  const { products } = await collections()
  return products.find().sort({ sortOrder: 1, name: 1 }).toArray()
}

export async function getProductDoc(id: string): Promise<ProductDoc | null> {
  const { products } = await collections()
  return products.findOne({ _id: id })
}

export async function createProduct(input: unknown): Promise<string> {
  const data = await readProduct(input)
  const { products } = await collections()
  const base = slugify(data.name) || 'treat'
  const now = new Date()
  for (let attempt = 1; attempt <= 50; attempt++) {
    const id = randomUUID()
    try {
      await products.insertOne({
        _id: id,
        slug: attempt === 1 ? base : `${base}-${attempt}`,
        ...data,
        photoId: null,
        archived: false,
        createdAt: now,
        updatedAt: now,
      })
      return id
    } catch (error) {
      if (!isDuplicate(error, 'slug')) throw error
    }
  }
  throw new InputError('Choose a different product name.', { name: 'Choose a different product name.' })
}

/** The web address (slug) stays as it was, so shared links keep working. */
export async function updateProduct(id: string, input: unknown): Promise<void> {
  const data = await readProduct(input)
  const { products } = await collections()
  const result = await products.updateOne({ _id: id }, { $set: { ...data, updatedAt: new Date() } })
  if (result.matchedCount === 0) throw new InputError('That product no longer exists.')
}

async function patchProduct(
  id: string,
  patch: Partial<Pick<ProductDoc, 'archived' | 'inStock' | 'photoId'>>,
): Promise<void> {
  const { products } = await collections()
  const result = await products.updateOne({ _id: id }, { $set: { ...patch, updatedAt: new Date() } })
  if (result.matchedCount === 0) throw new InputError('That product no longer exists.')
}

/** Archiving takes a product off the menu but keeps it, so it can come back. */
export const setProductArchived = (id: string, archived: boolean) => patchProduct(id, { archived })
export const setProductInStock = (id: string, inStock: boolean) => patchProduct(id, { inStock })
export const setProductPhoto = (id: string, photoId: string | null) => patchProduct(id, { photoId })

/**
 * Removes a product for good and returns its name. Past orders are unaffected:
 * each order keeps its own copy of the name, choices and price. A product that
 * is inside a hamper cannot be deleted, as the hamper would silently change.
 */
export async function deleteProduct(id: string): Promise<string> {
  const { products, hampers, photos } = await collections()
  const doc = await products.findOne({ _id: id })
  if (!doc) throw new InputError('That product no longer exists.')
  const inside = await hampers.find({ 'items.productId': id }, { projection: { name: 1 } }).toArray()
  if (inside.length > 0) {
    const names = inside.map((h) => h.name)
    const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
    throw new InputError(
      `${doc.name} is in the ${list} ${names.length === 1 ? 'hamper' : 'hampers'}. Take it out of ${names.length === 1 ? 'that hamper' : 'those hampers'} first, or archive it instead.`,
    )
  }
  await products.deleteOne({ _id: id })
  // Photos are stored by their contents, so another product or hamper may share this one.
  if (doc.photoId) {
    const photoId = doc.photoId
    const shared = (await products.findOne({ photoId }, { projection: { _id: 1 } }))
      ?? (await hampers.findOne({ photoId }, { projection: { _id: 1 } }))
    if (!shared) await photos.deleteOne({ _id: photoId })
  }
  return doc.name
}

export async function createCategory(input: unknown): Promise<string> {
  const data = parseInput(categoryInputSchema, input)
  const { categories } = await collections()
  const id = slugify(data.name)
  if (!id) throw new InputError('Use letters or numbers in the name.', { name: 'Use letters or numbers in the name.' })
  const now = new Date()
  try {
    await categories.insertOne({ _id: id, ...data, archived: false, createdAt: now, updatedAt: now })
  } catch (error) {
    if (!isDuplicate(error)) throw error
    throw new InputError('There is already a category with that name.', {
      name: 'There is already a category with that name.',
    })
  }
  return id
}

export async function updateCategory(id: string, input: unknown): Promise<void> {
  const data = parseInput(categoryInputSchema, input)
  const { categories } = await collections()
  const result = await categories.updateOne({ _id: id }, { $set: { ...data, updatedAt: new Date() } })
  if (result.matchedCount === 0) throw new InputError('That category no longer exists.')
}

export async function setCategoryArchived(id: string, archived: boolean): Promise<void> {
  const { categories } = await collections()
  const result = await categories.updateOne({ _id: id }, { $set: { archived, updatedAt: new Date() } })
  if (result.matchedCount === 0) throw new InputError('That category no longer exists.')
}
