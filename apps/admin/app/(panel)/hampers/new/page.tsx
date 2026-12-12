import type { Metadata } from 'next'
import Link from 'next/link'
import { ART_NAMES, TONES, listHampers, listProducts } from '@crumbini/db'
import { PageHead } from '@/components/Heads'
import { HamperForm } from '@/components/HamperForm'
import { requireAdmin } from '@/lib/auth'
import { saveHamper } from '../actions'

export const metadata: Metadata = { title: 'Add a hamper' }

export default async function NewHamperPage() {
  await requireAdmin()
  const [products, hampers] = await Promise.all([listProducts(), listHampers()])
  const last = hampers.reduce((most, h) => Math.max(most, h.sortOrder), 0)
  return (
    <>
      <Link href="/hampers" className="back">← Back to hampers</Link>
      <PageHead
        title="Add a hamper"
        info="A hamper is a box of products from your menu sold together at one price. Pick what goes inside, then set the price."
      />
      <HamperForm
        action={saveHamper.bind(null, null)}
        hamper={{
          name: '', shortDescription: '', description: '', items: [], price: null, inStock: true,
          sortOrder: last + 10, photo: '', art: 'treat', tone: 'rose',
        }}
        products={products.filter((p) => !p.archived).map((p) => ({ id: p._id, name: p.name, price: p.price, inStock: p.inStock }))}
        arts={ART_NAMES}
        tones={TONES}
        submit="Add hamper"
      />
    </>
  )
}
