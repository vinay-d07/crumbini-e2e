import type { Metadata } from 'next'
import Link from 'next/link'
import { ART_NAMES, TONES, listCategories, listProducts } from '@crumbini/db'
import { PageHead } from '@/components/Heads'
import { ProductForm, type ProductDraft } from '@/components/ProductForm'
import { requireAdmin } from '@/lib/auth'
import { saveProduct } from '../actions'

export const metadata: Metadata = { title: 'Add a product' }

export default async function NewProductPage() {
  await requireAdmin()
  const [categories, products] = await Promise.all([listCategories(), listProducts()])
  const last = products.reduce((most, p) => Math.max(most, p.sortOrder), 0)
  const blank: ProductDraft = {
    name: '', category: '', price: '', shortDescription: '', description: '', tags: '', allergens: '', weight: '', weightGrams: '500',
    isBestseller: false, isNew: false, eggType: 'egg', egglessExtra: '0', inStock: true, postable: false, vehicle: 'bike',
    leadTimeDays: '0', sortOrder: String(last + 10), art: 'wink', tone: 'pink', photo: '', options: [],
  }

  return (
    <>
      <Link href="/products" className="back">← Back to products</Link>
      <PageHead title="Add a product" info="Fill in the boxes and press Add product. It appears on the menu straight away unless you untick In stock." />
      <ProductForm
        action={saveProduct.bind(null, null)}
        product={blank}
        categories={categories.filter((c) => !c.archived).map((c) => ({ id: c._id, name: c.name }))}
        arts={ART_NAMES}
        tones={TONES}
        submit="Add product"
      />
    </>
  )
}
