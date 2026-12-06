'use client'

import { AnimatePresence, motion } from 'framer-motion'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { BagIcon, CloseIcon, MenuIcon } from '@crumbini/ui'
import logo from '@crumbini/ui/assets/brand/logo.svg'
import { useUiStore } from '@/lib/stores'
import { useBag } from './StoreProvider'

const LINKS = [
  { href: '/menu', label: 'Menu' },
  { href: '/hampers', label: 'Gift hampers' },
  { href: '/party-orders', label: 'Party orders' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
]

const MOBILE_LINKS = [{ href: '/', label: 'Home' }, ...LINKS, { href: '/orders', label: 'Track order' }]

export function Header() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const header = useRef<HTMLElement>(null)
  const openDrawer = useUiStore((s) => s.openDrawer)
  const { count, hydrated } = useBag()

  const active = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))

  useEffect(() => setMenuOpen(false), [pathname])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      toggle.current?.focus()
    }
    const onPointer = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setMenuOpen(false)
    }
    // The menu button disappears on wide screens, so the menu must not outlive it.
    const wide = window.matchMedia('(min-width: 921px)')
    const onWide = () => wide.matches && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    wide.addEventListener('change', onWide)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
      wide.removeEventListener('change', onWide)
    }
  }, [menuOpen])

  return (
    <header className="nav" ref={header}>
      <div className="container nav-inner">
        <div className="nav-start">
          <button
            ref={toggle}
            type="button"
            className="icon-btn nav-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
          <nav className="nav-links" aria-label="Main">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={active(link.href) ? 'nav-link is-active' : 'nav-link'}
                aria-current={active(link.href) ? 'page' : undefined}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <Link href="/" className="brand">
          <img src={logo.src} width={178} height={66} alt="Ms. Crumbini, home" />
        </Link>

        <div className="nav-actions">
          <Link
            href="/orders"
            className={active('/orders') ? 'nav-link nav-track is-active' : 'nav-link nav-track'}
          >
            Track order
          </Link>
          <Link href="/menu" className="btn btn-primary btn-sm nav-cta">Order now</Link>
          <button
            type="button"
            className="icon-btn cart-btn"
            onClick={openDrawer}
            aria-haspopup="dialog"
            aria-label={hydrated && count > 0 ? `Open your bag, ${count} ${count === 1 ? 'item' : 'items'}` : 'Open your bag'}
          >
            <BagIcon />
            {hydrated && count > 0 && <span className="cart-count" aria-hidden="true">{count > 99 ? '99+' : count}</span>}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            id="mobile-menu"
            className="mobile-menu"
            aria-label="Menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            {MOBILE_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                aria-current={active(link.href) ? 'page' : undefined}
              >
                {link.label}
              </Link>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
