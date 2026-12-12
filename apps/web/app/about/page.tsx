import type { Metadata } from 'next'
import Link from 'next/link'
import { CareCard, HowItWorks, PageHero } from '@crumbini/ui'
import sweetThings from '@crumbini/ui/assets/brand/sweet-things.svg'
import { Reveal } from '@/components/Reveal'
import { getSettings } from '@/lib/data'
import { pageMeta } from '@/lib/site'

export const metadata: Metadata = pageMeta({
  title: 'About us',
  description: 'Meet Ms. Crumbini, the Bengaluru home baker who believes every feeling deserves dessert.',
  path: '/about',
})

const PROMISES = [
  ['Baked when you order', 'You pre-order for the day you want it, and then we get the butter out.'],
  ['Kitchen to door', 'We are a cloud kitchen, so there is no café and no queue. All our fuss goes into the bake.'],
  ['Boxed like a gift', 'Every order leaves in our signature box with a little note inside.'],
] as const

export default async function AboutPage() {
  const { cities } = await getSettings()
  return (
    <>
      <PageHero
        eyebrow="About us"
        title="Meet Ms. Crumbini"
        lead="She believes every feeling deserves dessert."
        art="wink"
      />

      <section className="section">
        <div className="container">
          <Reveal className="about-grid">
            <div className="about-copy">
              <h2 className="section-title">Life happens. Eat crumbs.</h2>
              <p>
                Passed the exam? Cake. Got ghosted? Brownie. Survived Monday? Honestly, make it a box. Ms. Crumbini
                is here for the good days, the bad days and the 2am ones.
              </p>
              <p>We bake cupcakes, cookies, cakes, pastries, brownies and donuts, then send them to your door.</p>
              <div className="actions">
                <Link href="/menu" className="btn btn-primary">See the menu</Link>
                <Link href="/contact" className="btn">Say hi</Link>
              </div>
            </div>
            <img className="about-sticker" loading="lazy" src={sweetThings.src} width={208} height={134} alt="Sweet things for sweet souls" />
          </Reveal>
          <Reveal className="about-promises">
            <ul className="info-grid">
              {PROMISES.map(([title, text]) => (
                <li className="card" key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <section className="section about-after">
        <Reveal><HowItWorks /></Reveal>
      </section>

      <section className="section about-after">
        <Reveal className="container about-grid">
          <CareCard />
          <div className="about-copy">
            <h2 className="section-title">Where we deliver</h2>
            <p>We currently deliver in {cities.join(', ')}.</p>
            <p>Planning something bigger than one box? We take party and office orders too.</p>
            <Link href="/party-orders" className="btn btn-primary">Party &amp; corporate orders</Link>
          </div>
        </Reveal>
      </section>
    </>
  )
}
