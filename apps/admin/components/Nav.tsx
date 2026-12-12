'use client'

import Link from 'next/link'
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
