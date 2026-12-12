import Link from 'next/link'
import { whatsappUrl, type StoreSettings } from '@crumbini/core'
import { WhatsAppIcon } from '@crumbini/ui'
import { FooterEdge } from './FooterEdge'
import { Newsletter } from './Newsletter'

export function Footer({ settings }: { settings: StoreSettings }) {
  const { contact, cities } = settings
  return (
    <footer className="footer">
      <FooterEdge />
      <div className="container">
        <div className="footer-inner">
          <Newsletter />
          <nav className="footer-col" aria-label="Shop">
            <h3>Shop</h3>
            <Link href="/menu">Full menu</Link>
            <Link href="/hampers">Gift hampers &amp; combos</Link>
            <Link href="/menu?category=cakes">Celebration cakes</Link>
            <Link href="/menu?category=cookies">Cookie boxes</Link>
            <Link href="/menu?egg=eggless">Eggless picks</Link>
            <Link href="/party-orders">Party &amp; corporate</Link>
          </nav>
          <nav className="footer-col" aria-label="Help">
            <h3>Help</h3>
            <Link href="/about">About us</Link>
            <Link href="/contact">Contact us</Link>
            <Link href="/orders">Track an order</Link>
            <Link href="/cart">Your bag</Link>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
            <a href={`tel:${contact.phone.replace(/\s/g, '')}`}>{contact.phone}</a>
          </nav>
          <div className="footer-col">
            <h3>Find us</h3>
            <a className="footer-whatsapp" href={whatsappUrl(contact.whatsapp)} target="_blank" rel="noreferrer">
              <WhatsAppIcon size={20} />
              WhatsApp us
            </a>
            <a href={`https://www.instagram.com/${contact.instagram}/`} target="_blank" rel="noreferrer">
              @{contact.instagram}
            </a>
            <p>Delivering in {cities.join(', ')}</p>
          </div>
        </div>
        <div className="footer-wordmark" role="img" aria-label="Ms. Crumbini" />
        <div className="footer-base">
          <span>© {new Date().getFullYear()} Ms. Crumbini</span>
          <span>Life Happens • Eat Crumbs</span>
        </div>
      </div>
    </footer>
  )
}
