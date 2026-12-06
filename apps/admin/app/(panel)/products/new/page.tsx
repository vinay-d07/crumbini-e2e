import type { Metadata } from 'next'
import Link from 'next/link'
import { ART_NAMES, TONES, listCategories, listProducts } from '@crumbini/db'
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
    isBestseller: false, isNew: false, isEggless: false, inStock: true, postable: false, vehicle: 'bike',
    leadTimeDays: '0', sortOrder: String(last + 10), art: 'wink', tone: 'pink', photo: '', options: [],
  }

  return (
    <>
      <p><Link href="/products" className="text-link">Back to products</Link></p>
      <div className="page-head"><h1>Add a product</h1></div>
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
