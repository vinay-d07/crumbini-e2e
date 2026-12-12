import type { Metadata } from 'next'
import Link from 'next/link'
import { whatsappUrl } from '@crumbini/core'
import { ArrowRightIcon, PageHero, WhatsAppIcon } from '@crumbini/ui'
import { getSettings } from '@/lib/data'
import { pageMeta } from '@/lib/site'

export const metadata: Metadata = pageMeta({
  title: 'Contact us',
  description: 'Message Ms. Crumbini on WhatsApp about an order, a custom cake or a party in Bengaluru.',
  path: '/contact',
})

const TOPICS = [
  ['Ask about my order', 'Hi Ms. Crumbini! I have a question about my order. My order ID is '],
  ['Plan a custom cake', 'Hi Ms. Crumbini! I would like to ask about a custom cake for '],
  ['Party or office order', 'Hi Ms. Crumbini! I would like to ask about a bulk order for '],
  ['Something else', 'Hi Ms. Crumbini!'],
] as const

export default async function ContactPage() {
  const { contact, cities } = await getSettings()
  const external = { target: '_blank', rel: 'noreferrer' }
  return (
    <>
      <PageHero
        eyebrow="Contact us"
        title="Come say hi"
        lead="Message us on WhatsApp. Pick a topic and we will start the message for you."
        art="kiss"
      />
      <section className="section">
        <div className="container split">
          <div className="card contact-chat">
            <h2 className="subhead-flush">Chat on WhatsApp</h2>
            <ul className="topic-list">
              {TOPICS.map(([topic, message]) => (
                <li key={topic}>
                  <a href={whatsappUrl(contact.whatsapp, message)} {...external}>
                    {topic}
                    <ArrowRightIcon size={18} />
                  </a>
                </li>
              ))}
            </ul>
            <a className="btn btn-primary" href={whatsappUrl(contact.whatsapp)} {...external}>
              <WhatsAppIcon size={20} />
              Open WhatsApp
            </a>
          </div>
          <div className="card summary">
            <h2 className="subhead-flush">Other ways</h2>
            <dl className="order-meta contact-meta">
              <div>
                <dt>Phone</dt>
                <dd><a href={`tel:${contact.phone.replace(/\s/g, '')}`}>{contact.phone}</a></dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd><a href={`mailto:${contact.email}`}>{contact.email}</a></dd>
              </div>
              <div>
                <dt>Instagram</dt>
                <dd><a href={`https://www.instagram.com/${contact.instagram}/`} {...external}>@{contact.instagram}</a></dd>
              </div>
              <div>
                <dt>Delivering in</dt>
                <dd>{cities.join(', ')}</dd>
              </div>
            </dl>
            <Link href="/orders" className="btn">Track an order</Link>
          </div>
        </div>
      </section>
    </>
  )
}
