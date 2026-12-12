import type { Metadata } from 'next'
import Link from 'next/link'
import { favouritesFirst } from '@crumbini/core'
import { Art, Bite, HowItWorks, Shot } from '@crumbini/ui'
import sweetThings from '@crumbini/ui/assets/brand/sweet-things.svg'
import { Carousel } from '@/components/Carousel'
import { ProductCard } from '@/components/ProductCard'
import { Reveal } from '@/components/Reveal'
import { getProducts, getSettings } from '@/lib/data'
import { CrumbUnderline, HeroDoodles, PieWhisk } from '@/components/HeroArt'
import { heroMedia, socialMedia, stripMedia } from '@/lib/data/media'

// Title, description and link preview come from the layout; this only names the main address.
export const metadata: Metadata = { alternates: { canonical: '/' } }

export default async function HomePage() {
  const [products, settings] = await Promise.all([getProducts(), getSettings()])
  const handle = settings.contact.instagram

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <HeroDoodles />
            <p className="eyebrow hero-eyebrow">
              Ms. Crumbini Bakehouse <PieWhisk />
            </p>
            <h1 className="hero-title">
              <span className="hero-serif">Life happens.</span> <br />
              <em>
                Eat crumbs.
                <CrumbUnderline />
              </em>
            </h1>
            <p className="hero-lead">
              Cupcakes, cookies, cakes and brownies for every mood: the good days, the bad days and the 2am
              ones. Boxed with love by our cloud kitchen.
            </p>
            <div className="actions">
              <Link href="/menu" className="btn btn-primary btn-lg">Explore the menu</Link>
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
      <div className="strip" tabIndex={0} role="group" aria-label="Photo strip. Focus it to pause.">
        <div className="strip-track" aria-hidden="true">
          {[0, 1].map((copy) => (
            <div className="strip-row" key={copy}>
              {stripMedia.map((tile, i) => (
                <div className="strip-tile" key={i}>
                  <Shot art={tile.art} tone={tile.tone} photo={tile.photo} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section className="section">
        <Reveal><HowItWorks /></Reveal>
      </section>

      <section className="section talk">
        <Reveal className="container">
          <div className="talk-card">
            <div className="section-head section-head-center">
              <h2 className="section-title">Loved the dessert? Don&apos;t ghost us.</h2>
              <p>Follow along for new drops, box reveals and behind-the-scenes crumbs.</p>
              <a className="handle" href={`https://www.instagram.com/${handle}/`} target="_blank" rel="noreferrer">
                @{handle}
              </a>
            </div>
            <div className="talk-grid">
              {socialMedia.map((tile, i) => (
                <Shot key={i} art={tile.art} tone={tile.tone} photo={tile.photo} />
              ))}
            </div>
          </div>
        </Reveal>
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
