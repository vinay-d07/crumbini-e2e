'use client'

import Link, { useLinkStatus } from 'next/link'
import { usePathname } from 'next/navigation'

const LINKS = [
  { href: '/', label: 'Orders' },
  { href: '/products', label: 'Products' },
  { href: '/hampers', label: 'Hampers' },
  { href: '/categories', label: 'Categories' },
  { href: '/coupons', label: 'Coupons' },
  { href: '/settings', label: 'Settings' },
  { href: '/enquiries', label: 'Enquiries' },
]

/** While a nav link's page is loading: a bar runs along the top and the pill pulses. */
function Pending() {
  const { pending } = useLinkStatus()
  return pending ? <><span className="route-bar" aria-hidden="true" /><span className="nav-pending" aria-hidden="true" /></> : null
}

export function Nav({ waiting = 0 }: { waiting?: number }) {
  const pathname = usePathname()
  const isCurrent = (href: string) =>
    href === '/' ? pathname === '/' || pathname.startsWith('/orders') : pathname.startsWith(href)
  return (
    <nav aria-label="Admin">
      <ul className="admin-nav">
        {LINKS.map((link) => (
          <li key={link.href}>
            <Link href={link.href} aria-current={isCurrent(link.href) ? 'page' : undefined}>
              <Pending />
              {link.label}
              {link.href === '/' && waiting > 0 && (
                <span className="nav-count" aria-label={`, ${waiting} waiting for payment check`}>{waiting}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
