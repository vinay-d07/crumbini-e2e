import type { Category, Product } from '@crumbini/core'
import { listCategories, listProducts, toCategory, toProduct } from './catalog'
import { collections } from './collections'
import { HAMPER_CATEGORY, hamperToProduct } from './hampers'

/** What customers can see: nothing archived, and nothing in an archived category. */
export async function getMenu(): Promise<{ categories: Category[]; products: Product[] }> {
  const [categories, products] = await Promise.all([listCategories(), listProducts()])
  const live = categories.filter((c) => !c.archived)
  const ids = new Set(live.map((c) => c._id))
  const { hampers } = await collections()
  const gifts = (await hampers.find({ archived: false }).sort({ sortOrder: 1, name: 1 }).toArray())
    .map((doc) => hamperToProduct(doc, products))
  return {
    categories: [
      ...live.map(toCategory),
      ...(gifts.length > 0
        ? [{ id: HAMPER_CATEGORY, name: 'Gift hampers & combos', blurb: 'Boxes made to gift', art: 'treat' as const, tone: 'rose' as const }]
        : []),
    ],
    products: [...products.filter((p) => !p.archived && ids.has(p.category)).map(toProduct), ...gifts],
  }
}
