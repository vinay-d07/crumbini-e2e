import Link from 'next/link'
import { favouritesFirst, type CategoryId } from '@crumbini/core'
import { Art, Bite, HowItWorks, Shot } from '@crumbini/ui'
import sweetThings from '@crumbini/ui/assets/brand/sweet-things.svg'
import { Carousel } from '@/components/Carousel'
import { ProductCard } from '@/components/ProductCard'
import { Reveal } from '@/components/Reveal'
import { getCategories, getProducts } from '@/lib/data'
import { heroMedia } from '@/lib/data/media'
import { reviews } from '@/lib/data/reviews'

const SIGNATURE: CategoryId[] = ['cupcakes', 'cookies', 'cakes', 'brownies']

export default async function HomePage() {
  const [categories, products] = await Promise.all([getCategories(), getProducts()])
  const signature = SIGNATURE.flatMap((id) => categories.filter((c) => c.id === id))

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Ms. Crumbini Bakehouse</p>
            <h1 className="hero-title">
              Life happens. <br />
              <em>Eat crumbs.</em>
            </h1>
            <p className="hero-lead">
              Cupcakes, cookies, cakes and brownies for every mood: the good days, the bad days and the 2am
              ones. Boxed with love by our cloud kitchen.
            </p>
            <div className="actions">
              <Link href="/menu" className="btn btn-primary btn-lg">Explore the menu</Link>
              <Link href="/about" className="btn btn-lg">Meet Ms. Crumbini</Link>
            </div>
          </div>
          <div className="hero-visual">
            <Shot art={heroMedia.art} tone={heroMedia.tone} photo={heroMedia.photo} className="hero-shot" />
            <img
              className="hero-sticker"
              src={sweetThings.src}
              // Lazy so that pages which only prefetch this one do not preload it.
              loading="lazy"
              width={208}
              height={134}
              alt="Sweet things for sweet souls"
            />
          </div>
        </div>
      </section>

      <section className="section categories anchor" id="mood">
        <Reveal className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Signature cravings</p>
              <h2 className="section-title">What&apos;s the mood today?</h2>
            </div>
            <Link href="/menu" className="text-link">View full menu</Link>
          </div>
          <div className="cat-grid">
            {signature.map((category) => (
              <Link key={category.id} href={`/menu?category=${category.id}`} className="cat-card">
                <Shot art={category.art} tone={category.tone} />
                <span className="cat-name">{category.name}</span>
                <span className="cat-blurb">{category.blurb}</span>
              </Link>
            ))}
          </div>
        </Reveal>
      </section>

      <section className="section">
        <Reveal className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Gone in seconds</p>
              <h2 className="section-title">The fan faves</h2>
            </div>
            <Link href="/menu" className="text-link">See everything</Link>
          </div>
          <Carousel label="The fan faves">
            {favouritesFirst(products, 8).map((product) => <ProductCard key={product.id} product={product} />)}
          </Carousel>
        </Reveal>
      </section>

      {/* Focusable so that keyboard users can pause it, as hovering does for pointers. */}
      <div className="strip" tabIndex={0} role="group" aria-label="Customer reviews. Focus to pause.">
        <div className="strip-track">
          {/* The second copy makes the loop seamless, so screen readers skip it. */}
          {[0, 1].map((copy) => (
            <ul className="strip-row" key={copy} aria-hidden={copy === 1 || undefined}>
              {reviews.map((review) => (
                <li className="strip-tile review-card" key={review.name}>
                  <span className="review-stars" role="img" aria-label={`${review.rating} out of 5 stars`}>
                    {'★'.repeat(review.rating)}
                  </span>
                  <blockquote>“{review.text}”</blockquote>
                  <span className="review-name">{review.name}</span>
                  <span className="review-source">Google review</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      <section className="section">
        <Reveal><HowItWorks /></Reveal>
      </section>

      <Bite from="var(--bg)" to="var(--pink)" />
      <section className="cta-band">
        <Art name="treat" className="cta-art cta-art-start" />
        <Art name="kiss" className="cta-art cta-art-end" />
        <Reveal className="container cta-copy">
          <h2 className="section-title">Caught feelings?</h2>
          <p>Order another box. We won&apos;t judge, we&apos;ll just start preheating.</p>
          <div className="actions">
            <Link href="/menu" className="btn btn-primary btn-lg">Order now</Link>
            <Link href="/party-orders" className="btn btn-lg">Plan a celebration</Link>
          </div>
        </Reveal>
      </section>
    </>
  )
}
