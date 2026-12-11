'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { whatsappUrl, type StoreSettings } from '@crumbini/core'
import { ChatIcon, CloseIcon, WhatsAppIcon } from '@crumbini/ui'

/** The help button in the bottom corner of every page. */
export function Support({ contact, cities }: Pick<StoreSettings, 'contact' | 'cities'>) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const root = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    const onPress = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPress)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPress)
    }
  }, [open])

  return (
    <div className="support" ref={root}>
      {open && (
        <div className="support-panel" id="support-panel" role="group" aria-label="Support">
          <h2>Need help?</h2>
          <p className="field-hint">Ask us about an order, a payment or a custom cake.</p>
          <a
            className="btn btn-primary btn-block" target="_blank" rel="noreferrer"
            href={whatsappUrl(contact.whatsapp, 'Hi Ms. Crumbini! I need some help.')}
          >
            <WhatsAppIcon size={20} />
            Chat on WhatsApp
          </a>
          <dl>
            <div>
              <dt>Call</dt>
              <dd><a href={`tel:${contact.phone.replace(/\s/g, '')}`}>{contact.phone}</a></dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd><a href={`mailto:${contact.email}`}>{contact.email}</a></dd>
            </div>
            <div>
              <dt>Instagram</dt>
              <dd>
                <a href={`https://www.instagram.com/${contact.instagram}/`} target="_blank" rel="noreferrer">
                  @{contact.instagram}
                </a>
              </dd>
            </div>
            <div>
              <dt>Delivery</dt>
              <dd>{cities.join(', ')}, and by India Post</dd>
            </div>
          </dl>
          <Link href="/orders" className="text-link">Track an order</Link>
        </div>
      )}
      <button
        type="button" className="support-btn" ref={toggle} onClick={() => setOpen(!open)}
        aria-expanded={open} aria-controls={open ? 'support-panel' : undefined}
        aria-label={open ? 'Close support' : 'Open support'}
      >
        {open ? <CloseIcon size={24} /> : <ChatIcon size={26} />}
      </button>
    </div>
  )
}
