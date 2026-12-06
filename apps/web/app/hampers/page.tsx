import type { Metadata } from 'next'
import Link from 'next/link'
import { EmptyState, PageHero } from '@crumbini/ui'
import { ProductCard } from '@/components/ProductCard'
import { getProducts } from '@/lib/data'

export const metadata: Metadata = {
  title: 'Gift hampers & combos',
  description: 'Boxes of Ms. Crumbini treats, ready to gift.',
}

export default async function HampersPage() {
  const hampers = (await getProducts()).filter((p) => p.hamper)
  return (
    <>
      <PageHero
        eyebrow="Gift hampers & combos"
        title="Made to be gifted"
        lead="Our favourite treats, boxed together for birthdays, thank-yous and just-because."
        art="kiss"
      />
      <div className="container menu-wrap">
        {hampers.length > 0 ? (
          <div className="product-grid">
            {hampers.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        ) : (
          <EmptyState art="whisk" title="Hampers are being packed" text="New gift boxes are coming soon. Meanwhile, the menu has plenty.">
            <Link href="/menu" className="btn btn-primary">Browse the menu</Link>
          </EmptyState>
        )}
      </div>
    </>
  )
}
