import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { EGG_GROUP_ID, egglessExtra, eggTypeOf } from '@crumbini/core'
import { ART_NAMES, TONES, getProductDoc, listCategories } from '@crumbini/db'
import { PageHead, SectionHead } from '@/components/Heads'
import { ProductForm, type ProductDraft } from '@/components/ProductForm'
import { requireAdmin } from '@/lib/auth'
import { ActionForm } from '@/components/ActionForm'
import { deleteConfirm } from '@/lib/product-delete'
import { removeProduct, saveProduct } from '../actions'

export const metadata: Metadata = { title: 'Edit product' }

const rupees = (paise: number) => (paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2))

export default async function EditProductPage({ params }: PageProps<'/products/[id]'>) {
  await requireAdmin()
  const [doc, categories] = await Promise.all([getProductDoc((await params).id), listCategories()])
  if (!doc) notFound()

  const draft: ProductDraft = {
    name: doc.name,
    category: doc.category,
    price: rupees(doc.price),
    shortDescription: doc.shortDescription,
    description: doc.description,
    tags: doc.tags.join(', '),
    allergens: doc.allergens.join(', '),
    weight: doc.weight,
    weightGrams: String(doc.weightGrams ?? 500),
    isBestseller: doc.isBestseller ?? false,
    isNew: doc.isNew ?? false,
    eggType: eggTypeOf(doc),
    egglessExtra: rupees(egglessExtra(doc) ?? 0),
    inStock: doc.inStock,
    postable: doc.postable,
    vehicle: doc.vehicle,
    leadTimeDays: String(doc.leadTimeDays),
    sortOrder: String(doc.sortOrder),
    art: doc.art,
    tone: doc.tone,
    photo: doc.photoId ? `/photos/${doc.photoId}` : '',
    // The egg choice group is edited above, through the egg setting.
    options: doc.options.filter((group) => group.id !== EGG_GROUP_ID).map((group) => ({
      key: group.id,
      id: group.id,
      name: group.name,
      choices: group.choices.map((choice) => ({
        key: `${group.id}-${choice.id}`, id: choice.id, label: choice.label, delta: rupees(choice.priceDelta),
      })),
    })),
  }

  return (
    <>
      <Link href="/products" className="back">← Back to products</Link>
      <PageHead title={`Edit ${doc.name}`} info="Changes show on the shop as soon as you save. Bags that already hold this product keep working.">
        {doc.archived && <span className="tag tag-alert">Archived</span>}
      </PageHead>
      <ProductForm
        key={doc.updatedAt.toISOString()}
        action={saveProduct.bind(null, doc._id)}
        product={draft}
        categories={categories
          .filter((c) => !c.archived || c._id === doc.category)
          .map((c) => ({ id: c._id, name: c.name }))}
        arts={ART_NAMES}
        tones={TONES}
        submit="Save changes"
      />
      <section className="card stack danger-zone" aria-labelledby="delete-product">
        <SectionHead
          id="delete-product" title="Delete this product"
          info="Deleting removes it for good. Past orders keep their details. If you only want it off the menu for a while, archive it from the products list instead."
        />
        <p className="muted">This cannot be undone. A product that is inside a hamper has to be taken out of the hamper first.</p>
        <ActionForm
          submit={`Delete ${doc.name}`}
          danger
          confirm={deleteConfirm(doc.name)}
          action={removeProduct.bind(null, doc._id, true)}
        />
      </section>
    </>
  )
}
