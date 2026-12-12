import type { ReactNode } from 'react'
import { EGG_LABELS, eggTypeOf, type ArtName, type EggType, type Product } from '@crumbini/core'
import { Art } from './Art'
import { Scallop } from './Edge'

export function PageHero({ eyebrow, title, lead, art, children }: {
  eyebrow: string
  title: string
  lead: string
  art: ArtName
  children?: ReactNode
}) {
  return (
    <>
      <header className="page-hero">
        <div className="container page-hero-inner">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="page-title">{title}</h1>
            <p className="page-lead">{lead}</p>
            {children}
          </div>
          <Art name={art} className="page-hero-art" />
        </div>
      </header>
      <Scallop from="var(--latte)" />
    </>
  )
}

export function EmptyState({ art, title, text, children, heading: Heading = 'h2' }: {
  art: ArtName
  title: string
  text: string
  children?: ReactNode
  heading?: 'h1' | 'h2'
}) {
  return (
    <div className="empty-state">
      <Art name={art} className="empty-art" />
      <Heading className="empty-title">{title}</Heading>
      <p>{text}</p>
      {children}
    </div>
  )
}

export function Badges({ product }: { product: Pick<Product, 'isBestseller' | 'isNew'> }) {
  return (
    <>
      {product.isBestseller && <span className="badge badge-cherry">Fan fave</span>}
      {product.isNew && <span className="badge">New</span>}
    </>
  )
}

/** The square-and-dot food mark: green for eggless, amber for egg. Products made either way show both. */
export function EggDot({ type }: { type: Exclude<EggType, 'both'> }) {
  return <i className={`egg-dot egg-dot-${type}`} aria-hidden="true" />
}

export function EggMark({ product, className }: {
  product: Pick<Product, 'eggType' | 'isEggless' | 'options'>
  className?: string
}) {
  const type = eggTypeOf(product)
  return (
    <span className={['egg-mark', `egg-mark-${type}`, className].filter(Boolean).join(' ')}>
      {type === 'both' ? <><EggDot type="egg" /><EggDot type="eggless" /></> : <EggDot type={type} />}
      {EGG_LABELS[type]}
    </span>
  )
}

const STEPS: { art: ArtName; title: string; text: string }[] = [
  { art: 'wink', title: 'You pick', text: 'Choose your treats and a delivery slot that suits you.' },
  { art: 'whisk', title: 'We bake', text: 'Your order goes to the kitchen and gets mixed, baked and finished.' },
  { art: 'kiss', title: 'We box it', text: 'Packed like a gift in our signature box, with a little note inside.' },
  { art: 'shades', title: 'It lands', text: 'Follow it to your door, then pretend you will share.' },
]

export function HowItWorks() {
  return (
    <div className="container">
      <div className="section-head section-head-center">
        <div>
          <p className="eyebrow">How it works</p>
          <h2 className="section-title">From our oven to your door</h2>
        </div>
      </div>
      <ol className="step-grid">
        {STEPS.map((step, i) => (
          <li className="step" key={step.title}>
            <Art name={step.art} />
            <span className="step-no">Step {i + 1}</span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}

const RULES = [
  ['Warm it up', 'Microwave for 10 to 15 seconds, or longer, until pleasantly warm.'],
  ['Keep it cool', 'Store your dessert in a cool, dry place.'],
  ['Saving some?', 'Refrigerate it, then let it come to room temperature or microwave before eating.'],
  ['Don’t wait', 'Best enjoyed within 3 to 4 days.'],
] as const

export function CareCard() {
  return (
    <section className="rules" aria-label="Sweet rules">
      <h2>Sweet rules</h2>
      <dl>
        {RULES.map(([term, text]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <p>Sharing with others is optional!</p>
    </section>
  )
}
