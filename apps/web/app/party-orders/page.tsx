import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHero } from '@crumbini/ui'
import { PartyForm } from '@/components/PartyForm'
import { Reveal } from '@/components/Reveal'
import { getSettings } from '@/lib/data'
import { pageMeta } from '@/lib/site'

export const metadata: Metadata = pageMeta({
  title: 'Party & corporate orders',
  description: 'Big boxes and celebration cakes for parties and offices in Bengaluru, baked for the date you choose.',
  path: '/party-orders',
})

const CARDS = [
  {
    title: 'Parties',
    text: 'Birthdays, showers, farewells, house parties and every “just because” in between.',
    points: ['A celebration cake as the centrepiece', 'Cupcake and donut boxes to pass around', 'A message on the cake'],
  },
  {
    title: 'Corporate',
    text: 'Team treats, client gifting, launches and office celebrations.',
    points: [
      'Cookie and brownie boxes for the whole team',
      'Gift boxes for clients, with a note inside',
      'Eggless picks for mixed crowds',
    ],
  },
]

const HOW = [
  ['Tell us the plan', 'Fill in the form with your date, head count and what you have in mind.'],
  ['We confirm the details', 'We reply with what we can bake, the price and the delivery time.'],
  ['We bake and deliver', 'Once you say yes, your order goes on our baking calendar.'],
] as const

export default async function PartyOrdersPage() {
  const settings = await getSettings()
  return (
    <>
      <PageHero
        eyebrow="Party & corporate orders"
        title="Crumbs for the whole crowd"
        lead="Big boxes and celebration cakes for your people, baked for the date you choose."
        art="laugh"
      >
        <a href="#enquiry" className="btn btn-primary party-jump">Plan my order</a>
      </PageHero>

      <section className="section">
        <Reveal className="container">
          <ul className="info-grid info-grid-two">
            {CARDS.map((card) => (
              <li className="card" key={card.title}>
                <h2>{card.title}</h2>
                <p>{card.text}</p>
                <ul className="ticks">
                  {card.points.map((point) => <li key={point}>{point}</li>)}
                </ul>
              </li>
            ))}
          </ul>
          <div className="section-more">
            <Link href="/menu" className="text-link">Browse the menu for ideas</Link>
          </div>
        </Reveal>
      </section>

      <section className="section party-enquiry" id="enquiry">
        <div className="container split">
          <PartyForm settings={settings} />
          <aside className="card summary">
            <h2 className="subhead-flush">How it works</h2>
            <ol className="how-list">
              {HOW.map(([title, text]) => (
                <li key={title}>
                  <strong>{title}</strong>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </section>
    </>
  )
}
