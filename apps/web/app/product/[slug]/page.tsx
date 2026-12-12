import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { relatedProducts } from '@crumbini/core'
import { ArrowLeftIcon, Badges, CareCard, EggMark, Shot, TruckIcon } from '@crumbini/ui'
import { BuyPanel } from '@/components/BuyPanel'
import { ProductCard } from '@/components/ProductCard'
import { Reveal } from '@/components/Reveal'
import { getProduct, getProducts } from '@/lib/data'

export async function generateMetadata({ params }: PageProps<'/product/[slug]'>): Promise<Metadata> {
  const product = await getProduct((await params).slug)
  return product ? { title: product.name, description: product.shortDescription } : { title: 'Not found' }
}

export default async function ProductPage({ params, searchParams }: PageProps<'/product/[slug]'>) {
  const product = await getProduct((await params).slug)
  const eggless = (await searchParams).egg === 'eggless'
  if (!product) notFound()
  const related = relatedProducts(product, await getProducts(), 6)

  return (
    <section className="section pdp">
      <div className="container">
        <Link href="/menu" className="back-link"><ArrowLeftIcon size={18} />Back to menu</Link>
        <div className="pdp-grid">
          <Shot art={product.art} tone={product.tone} photo={product.photo} alt={product.name} className="pdp-media" />
          <div className="pdp-info">
            <div className="pdp-badges"><Badges product={product} /></div>
            <h1 className="pdp-title">{product.name}</h1>
            <div className="pdp-marks"><EggMark product={product} /></div>
            <p className="pdp-desc">{product.description}</p>
            <BuyPanel
              key={product.id}
              eggless={eggless}
              product={{
                id: product.id, name: product.name, price: product.price,
                options: product.options, inStock: product.inStock,
              }}
            />
            {product.hamper && (
              <div>
                <h2 className="pdp-title" style={{ fontSize: '1.1rem' }}>What&apos;s inside</h2>
                <ul className="pdp-facts">
                  {product.hamper.items.map((item) => (
                    <li key={item.name}>{item.quantity} × {item.name}</li>
                  ))}
                </ul>
              </div>
            )}
            <p className="pdp-delivery">
              <TruckIcon size={26} />
              <span>
                <strong>Delivery:</strong>{' '}
                {product.postable ? 'Bengaluru, and by post across India' : 'Bengaluru only'}
                <small>
                  {product.postable
                    ? 'Porter to your door in Bengaluru, India Post everywhere else.'
                    : 'Delivered fresh by Porter inside Bengaluru.'}
                </small>
              </span>
            </p>
            <ul className="pdp-facts">
              <li><strong>Weight:</strong> {product.weight}</li>
              <li><strong>Contains:</strong> {product.allergens.join(', ')}</li>
            </ul>
            <CareCard />
          </div>
        </div>

        {related.length > 0 && (
          <Reveal>
            <h2 className="subhead">You might also crave</h2>
            <div className="product-grid">
              {related.map((other) => <ProductCard key={other.id} product={other} />)}
            </div>
          </Reveal>
        )}
      </div>
    </section>
  )
}
