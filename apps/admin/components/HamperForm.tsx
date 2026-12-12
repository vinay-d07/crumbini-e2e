'use client'

import { useState } from 'react'
import { formatMoney } from '@crumbini/core'
import { ActionForm } from './ActionForm'
import { Field, FieldMessage } from './Field'
import { Legend } from './Heads'
import type { Action } from './useAction'

const rupees = (paise: number) => (paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2))

/** Rupees as typed to paise, or null if unreadable. */
function toPaise(text: string): number | null {
  const match = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(text.trim().replace(/[₹,\s]/g, ''))
  return match ? Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0')) : null
}

export interface HamperProduct { id: string; name: string; price: number; inStock: boolean }

export interface HamperDraft {
  name: string
  shortDescription: string
  description: string
  items: { productId: string; quantity: number }[]
  /** Paise, or null for a new hamper. */
  price: number | null
  inStock: boolean
  sortOrder: number
  photo: string
  art: string
  tone: string
}

interface Row { key: string; productId: string; quantity: string }

const newKey = () => Math.random().toString(36).slice(2, 10)

export function HamperForm({ action, hamper, products, arts, tones, submit }: {
  action: Action
  hamper: HamperDraft
  products: HamperProduct[]
  arts: readonly string[]
  tones: readonly string[]
  submit: string
}) {
  const [rows, setRows] = useState<Row[]>(() =>
    hamper.items.length > 0
      ? hamper.items.map((i) => ({ key: newKey(), productId: i.productId, quantity: String(i.quantity) }))
      : [{ key: newKey(), productId: '', quantity: '1' }])
  const [price, setPrice] = useState(hamper.price === null ? '' : rupees(hamper.price))

  const byId = new Map(products.map((p) => [p.id, p]))
  const change = (key: string, patch: Partial<Row>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const quantityOf = (row: Row) => (/^\d{1,2}$/.test(row.quantity.trim()) ? Number(row.quantity) : 0)
  const worth = rows.reduce((sum, r) => sum + (byId.get(r.productId)?.price ?? 0) * quantityOf(r), 0)
  const treats = rows.reduce((n, r) => n + (r.productId ? quantityOf(r) : 0), 0)
  const priced = toPaise(price)
  const saving = priced !== null && worth > 0 ? worth - priced : null
  const items = rows
    .filter((r) => r.productId)
    .map((r) => ({ productId: r.productId, quantity: r.quantity.trim() }))

  return (
    <ActionForm className="stack" primary submit={submit} action={action}>
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      <fieldset className="card form-grid">
        <Legend title="The hamper" info="The name and words customers see. Hampers appear on the menu under Gift hampers and on their own page." />
        <Field name="name" label="Name" wide required>
          <input id="name" name="name" className="input" maxLength={80} defaultValue={hamper.name} />
        </Field>
        <Field name="shortDescription" label="Short description" wide required>
          <input id="shortDescription" name="shortDescription" className="input" maxLength={160} defaultValue={hamper.shortDescription} />
        </Field>
        <Field name="description" label="Description" wide required>
          <textarea id="description" name="description" className="textarea" maxLength={2000} defaultValue={hamper.description} />
        </Field>
      </fieldset>

      <fieldset className="card stack">
        <Legend
          title="What is inside"
          info="Pick each product from the list and say how many go in the box. The real total of the products is worked out for you, so you can see what the customer saves."
        />
        <ul className="hamper-items">
          {rows.map((row, i) => {
            const product = byId.get(row.productId)
            const taken = new Set(rows.filter((r) => r.key !== row.key).map((r) => r.productId))
            return (
              <li key={row.key} className="hamper-item">
                <div className="field">
                  <label htmlFor={`product-${row.key}`}>Product {i + 1}</label>
                  <select
                    id={`product-${row.key}`} className="select" value={row.productId}
                    onChange={(e) => change(row.key, { productId: e.target.value })}
                  >
                    <option value="">Choose a product</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id} disabled={taken.has(p.id)}>
                        {p.name} · {formatMoney(p.price)}{p.inStock ? '' : ' (sold out)'}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor={`qty-${row.key}`}>How many</label>
                  <input
                    id={`qty-${row.key}`} className="input" inputMode="numeric" maxLength={2} value={row.quantity}
                    onChange={(e) => change(row.key, { quantity: e.target.value.replace(/\D/g, '') })}
                  />
                </div>
                <span className="line-cost" aria-label="Cost of these">
                  {product ? formatMoney(product.price * quantityOf(row)) : '—'}
                </span>
                <button
                  type="button" className="copy-btn" disabled={rows.length === 1}
                  aria-label={`Remove ${product?.name ?? `product ${i + 1}`}`}
                  onClick={() => setRows((all) => all.filter((r) => r.key !== row.key))}
                >
                  Remove
                </button>
              </li>
            )
          })}
        </ul>
        <FieldMessage name="items" />
        <button
          type="button" className="btn btn-sm self-start"
          onClick={() => setRows((all) => [...all, { key: newKey(), productId: '', quantity: '1' }])}
        >
          + Add another product
        </button>
      </fieldset>

      <fieldset className="card form-grid">
        <Legend
          title="Price and availability"
          info="Set the price customers pay for the whole hamper. The total of the products is shown so you can price it as a deal. A hamper is sold out on its own when anything inside is sold out."
        />
        <div className="hamper-sum wide" aria-live="polite">
          <div><span>{treats} {treats === 1 ? 'treat' : 'treats'} inside, bought separately</span><strong>{formatMoney(worth)}</strong></div>
          {priced !== null && worth > 0 && (
            <div className={saving !== null && saving >= 0 ? 'saving' : 'over'}>
              <span>Your hamper price</span>
              <span>
                {saving !== null && saving > 0 && <><s>{formatMoney(worth)}</s>{' '}</>}
                <strong>{formatMoney(priced)}</strong>
                {saving !== null && saving > 0 && ` · customer saves ${formatMoney(saving)} (${Math.round((saving / worth) * 100)}%)`}
                {saving !== null && saving < 0 && ` · ${formatMoney(-saving)} more than buying separately`}
              </span>
            </div>
          )}
        </div>
        <Field name="price" label="Hamper price (₹)" required hint="What the customer pays for the whole hamper.">
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              id="price" name="price" className="input" inputMode="decimal" value={price}
              placeholder={worth > 0 ? rupees(worth) : ''} onChange={(e) => setPrice(e.target.value)}
            />
            <button type="button" className="btn btn-sm" disabled={worth === 0} onClick={() => setPrice(rupees(worth))}>
              Use total
            </button>
          </div>
        </Field>
        <Field name="sortOrder" label="Menu order" hint="Lower numbers come first.">
          <input id="sortOrder" name="sortOrder" className="input" inputMode="numeric" defaultValue={hamper.sortOrder} />
        </Field>
        <div className="wide checks">
          <label className="check"><input type="checkbox" name="inStock" defaultChecked={hamper.inStock} />In stock</label>
        </div>
      </fieldset>

      <fieldset className="card form-grid">
        <Legend title="Picture" info="A photo of the packed hamper sells it best. Without one, the menu shows the mascot on the background you pick." />
        <Field name="photo" label="Photo (JPEG, PNG or WebP, up to 5 MB)" wide>
          <input id="photo" name="photo" type="file" className="input" accept="image/jpeg,image/png,image/webp" />
        </Field>
        {hamper.photo && (
          <div className="wide photo-current">
            {/* eslint-disable-next-line @next/next/no-img-element -- a stored photo, already resized */}
            <img src={hamper.photo} alt="Current photo" width={160} />
            <label className="check"><input type="checkbox" name="removePhoto" />Remove this photo</label>
          </div>
        )}
        <Field name="art" label="Mascot shown without a photo">
          <select id="art" name="art" className="select" defaultValue={hamper.art}>
            {arts.map((a) => <option key={a}>{a}</option>)}
          </select>
        </Field>
        <Field name="tone" label="Background">
          <select id="tone" name="tone" className="select" defaultValue={hamper.tone}>
            {tones.map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
      </fieldset>
    </ActionForm>
  )
}
