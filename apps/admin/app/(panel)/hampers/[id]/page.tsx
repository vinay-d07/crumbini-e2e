import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ART_NAMES, TONES, getHamperDoc, listProducts } from '@crumbini/db'
import { PageHead } from '@/components/Heads'
import { HamperForm } from '@/components/HamperForm'
import { requireAdmin } from '@/lib/auth'
import { saveHamper } from '../actions'

export const metadata: Metadata = { title: 'Edit hamper' }

export default async function EditHamperPage({ params }: PageProps<'/hampers/[id]'>) {
  await requireAdmin()
  const [hamper, products] = await Promise.all([getHamperDoc((await params).id), listProducts()])
  if (!hamper) notFound()
  const inside = new Set(hamper.items.map((i) => i.productId))
  return (
    <>
      <Link href="/hampers" className="back">← Back to hampers</Link>
      <PageHead title={`Edit ${hamper.name}`} info="Changes show on the shop as soon as you save.">
        {hamper.archived && <span className="tag tag-alert">Archived</span>}
      </PageHead>
      <HamperForm
        key={hamper.updatedAt.toISOString()}
        action={saveHamper.bind(null, hamper._id)}
        hamper={{
          name: hamper.name, shortDescription: hamper.shortDescription, description: hamper.description,
          items: hamper.items, price: hamper.price, inStock: hamper.inStock, sortOrder: hamper.sortOrder,
          photo: hamper.photoId ? `/photos/${hamper.photoId}` : '', art: hamper.art, tone: hamper.tone,
        }}
        // Archived products already in the hamper stay listed, so the hamper can still be saved.
        products={products
          .filter((p) => !p.archived || inside.has(p._id))
          .map((p) => ({ id: p._id, name: p.archived ? `${p.name} (archived)` : p.name, price: p.price, inStock: p.inStock }))}
        arts={ART_NAMES}
        tones={TONES}
        submit="Save changes"
      />
    </>
  )
}
