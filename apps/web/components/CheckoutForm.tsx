'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  availableDates, areaFor, checkoutSchema, computeTotals, deliveryArea, formatDeliveryDate, formatMoney,
  formatSlot, longestLeadTime, normalisePhone, pricingFor, unpostableNames, whatsappUrl, type DeliveryArea,
  type DeliveryMethod,
} from '@crumbini/core'
import { Art, EmptyState, OrderTotals } from '@crumbini/ui'
import { locateAddress, placeOrder, quoteOrder, uploadProof, type QuoteResult } from '@/lib/actions'
import { rememberOrder } from '@/lib/order-history'
import { forgetPendingOrder, keyForOrder } from '@/lib/pending-order'
import { useBagStore, useDraftStore, type CheckoutDraft } from '@/lib/stores'
import { useFormErrors } from '@/lib/use-form-errors'
import { BagNotices } from './BagNotices'
import { Field, fieldProps } from './Field'
import { MenuUnavailable } from './MenuUnavailable'
import { PinMap } from './PinMap'
import { Skeleton } from './Skeleton'
import { useBag, useStore } from './StoreProvider'

/** Long enough for the overlay to read as a step, not a flicker. */
const MIN_BAKING_MS = 1200

/** Until a whole pincode is typed, the form shows the Bengaluru choices. */
const hasPincode = (pincode: string) => /^\d{6}$/.test(pincode.trim())
const inBengaluru = (pincode: string) => !hasPincode(pincode) || deliveryArea(pincode) === 'local'
const areaOf = (pincode: string, method: DeliveryMethod): DeliveryArea =>
  hasPincode(pincode) ? areaFor(pincode, method) : 'local'

const PROOF_PIXELS = 1600

/** Shrinks a screenshot in the browser, so the upload is small and quick. */
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, PROOF_PIXELS / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.82)
}

export function CheckoutForm() {
  const router = useRouter()
  const { settings, menuAvailable } = useStore()
  const { lines, subtotal, hydrated } = useBag()
  const clearBag = useBagStore((s) => s.clear)
  const draft = useDraftStore((s) => s.draft)
  const update = useDraftStore((s) => s.update)
  const [placing, setPlacing] = useState(false)
  const [failure, setFailure] = useState('')
  const busy = useRef(false)
  const form = useRef<HTMLFormElement>(null)
  const overlay = useRef<HTMLDivElement>(null)

  // Payment: the customer scans the QR, then says they paid and adds proof.
  const [paid, setPaid] = useState(false)
  const [proofUrl, setProofUrl] = useState('')
  const [proofName, setProofName] = useState('')
  const [proofError, setProofError] = useState('')
  const [uploading, setUploading] = useState(false)

  // Coupon: the code only counts once "Apply" is pressed.
  const [couponInput, setCouponInput] = useState('')
  const [couponCode, setCouponCode] = useState('')

  const [quote, setQuote] = useState<QuoteResult | null>(null)
  const [quoting, setQuoting] = useState(false)

  const bagKey = JSON.stringify(lines.map(({ productId, selections, quantity }) => [productId, selections, quantity]))
  const phoneForCoupon = draft.phone
  const bengaluru = inBengaluru(draft.pincode)
  // Outside Bengaluru the post is the only way, so the choice is not offered.
  const method: DeliveryMethod = bengaluru ? draft.deliveryMethod : 'india_post'
  const area = areaOf(draft.pincode, method)
  const local = area === 'local'
  const leadTimeDays = longestLeadTime(lines.map((l) => l.product))
  const dates = availableDates(new Date(), settings, leadTimeDays)
  const blocked = unpostableNames(lines.map((l) => l.product), area)
  const soldOut = [...new Set(lines.filter((l) => !l.product.inStock).map((l) => l.product.name))]
  // Anything saved earlier that is no longer on offer falls back to the first choice.
  const values: CheckoutDraft = {
    ...draft,
    state: draft.state || (hasPincode(draft.pincode) && bengaluru && method === 'india_post' ? 'Karnataka' : ''),
    date: dates.includes(draft.date) ? draft.date : dates[0] ?? '',
    slotId: settings.slots.some((s) => s.id === draft.slotId) ? draft.slotId : settings.slots[0]?.id ?? '',
    payment: 'upi',
    deliveryMethod: method,
  }

  const schemaFor = (v: CheckoutDraft) =>
    checkoutSchema(settings, new Date(), { area: areaOf(v.pincode, v.deliveryMethod), leadTimeDays })
  const { errors, onBlur, onChange, checkAll } = useFormErrors<CheckoutDraft>((v) => schemaFor(v).safeParse(v).error)

  // Fetch today's menu, so the bag is priced against it before anything is paid.
  useEffect(() => {
    router.refresh()
  }, [router])

  useEffect(() => {
    if (placing) overlay.current?.focus()
  }, [placing])

  // The delivery fee is only worked out when the customer asks, once the whole address is in.
  // The pin only matters for Porter. A moved pin counts as a changed address.
  const pin = method === 'porter' && values.lat !== null && values.lng !== null
    ? { lat: Math.round(values.lat * 1e5) / 1e5, lng: Math.round(values.lng * 1e5) / 1e5 }
    : null
  const addressText = JSON.stringify({
    deliveryMethod: method, pincode: values.pincode.trim(), address: values.address.trim(),
    city: values.city.trim(), state: values.state.trim(), lat: pin?.lat ?? null, lng: pin?.lng ?? null,
  })
  const addressComplete =
    hasPincode(values.pincode) && values.address.trim().length >= 8 && values.city.trim().length >= 2 &&
    (method !== 'india_post' || values.state.trim().length >= 2) && (method !== 'porter' || pin !== null)

  // Finding the address on the map is only a first guess; the customer moves the pin to the door.
  const [locating, setLocating] = useState(false)
  const [mapNote, setMapNote] = useState('')
  const canFind = hasPincode(values.pincode) && values.address.trim().length >= 8
  async function findOnMap() {
    setLocating(true)
    setMapNote('')
    const found = await locateAddress(values.address.trim(), values.city.trim(), values.pincode.trim())
    setLocating(false)
    if (!found.ok) {
      setMapNote('We could not find that address. Tap the map to place the pin on your door.')
      return
    }
    update({ lat: found.lat, lng: found.lng })
    setMapNote(found.precision === 'pincode'
      ? 'We only found your pincode area. Drag the pin to your door.'
      : 'Check the pin and drag it to your door if it is off.')
  }
  function useMyLocation() {
    setMapNote('')
    if (!navigator.geolocation) {
      setMapNote('Your browser cannot share your location. Tap the map instead.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        update({ lat: position.coords.latitude, lng: position.coords.longitude })
        setMapNote('Check the pin and drag it to your door if it is off.')
      },
      () => {
        setLocating(false)
        setMapNote('We could not get your location. Tap the map to place the pin.')
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    )
  }
  const [asked, setAsked] = useState<string | null>(null)
  // The address that was priced no longer matches what is typed.
  const outdated = asked !== null && asked !== addressText

  useEffect(() => {
    if (!hydrated || lines.length === 0 || asked === null) return
    let stale = false
    setQuoting(true)
    void quoteOrder({
      ...JSON.parse(asked),
      lines: lines.map(({ productId, selections, quantity }) => ({ productId, selections, quantity })),
      phone: couponCode ? normalisePhone(phoneForCoupon) : '',
      couponCode,
    }).then((result) => {
      if (stale) return
      setQuote(result)
      setQuoting(false)
    })
    return () => { stale = true }
    // Runs for a new request, a new coupon or a changed bag, never while typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked, couponCode, bagKey, hydrated])

  const ready = quote?.ok === true && quote.delivery.deliverable && !quoting && !outdated
  const totals = ready && quote?.ok
    ? quote.totals
    : computeTotals(subtotal, { ...pricingFor(settings, area), deliveryFee: 0 })
  const couponNote = quote?.ok ? quote.coupon : null
  const appliedCoupon = couponNote?.ok ? couponNote.code : ''
  const closed = settings.storeClosed.closed || (quote?.ok === true && quote.closed)

  const set = <K extends keyof CheckoutDraft>(key: K, value: CheckoutDraft[K]) => {
    update({ [key]: value })
    onChange({ ...values, [key]: value }, key)
  }

  const text = (key: 'name' | 'phone' | 'email' | 'address' | 'city' | 'state' | 'pincode' | 'note') => ({
    ...fieldProps(key, errors[key]),
    value: values[key],
    onChange: (e: { target: { value: string } }) => {
      // A pin set for another pincode would be wrong for this one.
      if (key === 'pincode' && e.target.value !== values.pincode && values.lat !== null) update({ lat: null, lng: null })
      set(key, e.target.value)
    },
    onBlur: () => onBlur(values, key),
  })

  async function onProof(file: File | undefined) {
    setProofError('')
    if (!file) return
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setProofError('Choose a JPEG, PNG or WebP screenshot.')
      return
    }
    setUploading(true)
    setProofUrl('')
    try {
      const result = await uploadProof(await shrink(file))
      if (result.ok) {
        setProofUrl(result.url)
        setProofName(file.name)
      } else {
        setProofError(result.message)
      }
    } catch {
      setProofError('That image could not be read. Try a screenshot instead.')
    } finally {
      setUploading(false)
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (busy.current) return
    setFailure('')
    if (!checkAll(values, form.current)) return
    const refused = soldOut.length > 0
      ? `${soldOut.join(', ')} is sold out today`
      : blocked.length > 0 ? `${blocked.join(', ')} can only be delivered in Bengaluru` : ''
    if (refused) return fail(refused)
    if (!ready || quote?.ok !== true) return fail('please calculate the delivery fee first')
    if (!paid || !proofUrl) return fail('please pay with the QR code, tap “I’ve made the payment” and add your screenshot')
    const utr = values.utr.replace(/\s+/g, '')
    if (utr && !/^[A-Za-z0-9]{6,30}$/.test(utr)) return fail('the UTR should be 6 to 30 letters and digits, or leave it empty')

    const order = {
      details: { ...values, lat: pin?.lat ?? null, lng: pin?.lng ?? null },
      lines: lines.map(({ productId, selections, quantity }) => ({ productId, selections, quantity })),
      proofUrl,
      utr,
      couponCode: appliedCoupon,
      expectedTotal: totals.total,
    }

    busy.current = true
    setPlacing(true)
    // Waited for after success and failure alike, so the overlay never just flickers.
    const shown = new Promise((resolve) => setTimeout(resolve, MIN_BAKING_MS))
    try {
      const result = await placeOrder({ ...order, idempotencyKey: keyForOrder(order) }).finally(() => shown)
      if (!result.ok) {
        if (result.refresh) router.refresh()
        return fail(result.message)
      }
      forgetPendingOrder()
      rememberOrder(result.token)
      // The overlay stays up until the order page replaces this one.
      router.push(`/orders/${result.token}?new=1`)
      clearBag()
      update({ note: '', utr: '' })
    } catch {
      fail('we could not reach the kitchen')
    }
  }

  function fail(reason: string) {
    const sentence = reason.replace(/\.$/, '')
    setFailure(`We couldn't place your order: ${sentence}. Your bag is saved, so please try again.`)
    busy.current = false
    setPlacing(false)
  }

  if (!hydrated) return <Skeleton rows={4} label="Loading checkout" />

  const overlayNode = placing && (
    <div className="baking-overlay" role="alertdialog" aria-modal="true" aria-label="Placing your order" tabIndex={-1} ref={overlay}>
      <Art name="whisk" className="empty-art" />
      <p className="baking-text" role="status">Preheating the oven…</p>
    </div>
  )

  if (!menuAvailable && !placing) return <MenuUnavailable />

  if (lines.length === 0) {
    if (placing) return overlayNode
    return (
      <>
        <BagNotices />
        <EmptyState art="grumpy" title="Nothing to check out yet" text="Add a treat or two to your bag first.">
          <Link href="/menu" className="btn btn-primary">Browse the menu</Link>
        </EmptyState>
      </>
    )
  }

  if (closed && !placing) {
    return (
      <EmptyState art="shush" title="The shop is closed right now" text={settings.storeClosed.message}>
        <Link href="/menu" className="btn btn-primary">Browse the menu</Link>
      </EmptyState>
    )
  }

  const deliveryText = ready ? undefined : quoting ? 'Working it out…' : 'Calculate above'
  const payText = ready ? formatMoney(totals.total) : '—'
  const whatsapp = whatsappUrl(
    settings.contact.whatsapp,
    `Hi Ms. Crumbini! I have paid ${payText} by UPI for my order. Name: ${values.name || '-'}, mobile: ${values.phone || '-'}. ` +
    `${values.utr ? `UTR: ${values.utr}. ` : ''}Sending my screenshot here.`,
  )

  return (
    <>
      {overlayNode}
      <BagNotices />
      <form className="split" onSubmit={onSubmit} noValidate ref={form} inert={placing}>
        <div className="checkout-main">
          <fieldset className="card checkout-block">
            <legend className="checkout-legend"><span>1</span> Who&apos;s it for?</legend>
            <div className="form-grid">
              <Field id="name" label="Full name" error={errors.name} className="span-2">
                <input className="input" autoComplete="name" required {...text('name')} />
              </Field>
              <Field id="phone" label="Mobile number" error={errors.phone}>
                <input className="input" type="tel" inputMode="tel" autoComplete="tel-national" required {...text('phone')} />
              </Field>
              <Field id="email" label="Email" error={errors.email}>
                <input className="input" type="email" autoComplete="email" required {...text('email')} />
              </Field>
            </div>
          </fieldset>

          <fieldset className="card checkout-block">
            <legend className="checkout-legend"><span>2</span> Where should we bring it?</legend>
            <div className="form-grid">
              <Field id="address" label="Address" error={errors.address} className="span-2">
                <textarea
                  className="textarea" autoComplete="street-address" required
                  placeholder="Flat, building, street, landmark" {...text('address')}
                />
              </Field>
              <Field id="city" label="City" error={errors.city}>
                <input className="input" autoComplete="address-level2" maxLength={60} required {...text('city')} />
              </Field>
              <Field id="pincode" label="Pincode" error={errors.pincode}>
                <input className="input" inputMode="numeric" autoComplete="postal-code" maxLength={6} required {...text('pincode')} />
              </Field>

              {bengaluru && (
                <fieldset className="pdp-option span-2">
                  <legend>How should we deliver?</legend>
                  <div className="slot-grid">
                    <label className="choice">
                      <input type="radio" name="deliveryMethod" value="porter" checked={method === 'porter'} onChange={() => set('deliveryMethod', 'porter')} />
                      <span>Porter<small>Pick a date and time</small></span>
                    </label>
                    <label className="choice">
                      <input type="radio" name="deliveryMethod" value="india_post" checked={method === 'india_post'} onChange={() => set('deliveryMethod', 'india_post')} />
                      <span>India Post<small>No fixed time</small></span>
                    </label>
                  </div>
                </fieldset>
              )}

              {!bengaluru && (
                <p className="notice span-2">
                  Porter and the map are only for Bengaluru (560xxx pincodes). This address goes by India Post.
                </p>
              )}

              {method === 'porter' && (
                <div className="span-2 stack">
                  <strong>Pin your door on the map</strong>
                  <div className="actions">
                    <button type="button" className="btn" disabled={!canFind || locating} onClick={() => void findOnMap()}>
                      {locating ? 'Looking…' : 'Find my address'}
                    </button>
                    <button type="button" className="btn" disabled={locating} onClick={useMyLocation}>Use my location</button>
                  </div>
                  <PinMap
                    center={settings.shop}
                    pin={pin}
                    onPin={(point) => update({ lat: point.lat, lng: point.lng })}
                  />
                  <p className="field-hint" role="status">
                    {mapNote || (pin ? 'Drag the pin or tap the map to move it.' : 'Tap the map to drop a pin on your door. This sets your delivery fee and tells the rider where to go.')}
                  </p>
                </div>
              )}

              {method === 'india_post' && (
                <>
                  <Field id="state" label="State" error={errors.state} className="span-2">
                    <input className="input" autoComplete="address-level1" maxLength={60} required {...text('state')} />
                  </Field>
                  <div className="notice span-2" role="status">
                    <p>We post this order by India Post, so there is no delivery date or slot to pick.</p>
                    {blocked.length > 0 && (
                      <p>
                        <strong>Only available by Porter in Bengaluru:</strong> {blocked.join(', ')}.{' '}
                        <Link href="/cart" className="text-link">Edit your bag</Link> to continue.
                      </p>
                    )}
                  </div>
                </>
              )}

              {local && (
              <>
              <fieldset className="pdp-option span-2">
                <legend>Delivery date</legend>
                <div className="slot-grid">
                  {dates.map((date) => (
                    <label className="choice" key={date}>
                      <input type="radio" name="date" value={date} checked={values.date === date} onChange={() => set('date', date)} />
                      <span>{formatDeliveryDate(date)}</span>
                    </label>
                  ))}
                </div>
                {errors.date && <p className="field-error">{errors.date}</p>}
              </fieldset>
              <fieldset className="pdp-option span-2">
                <legend>Delivery slot</legend>
                <div className="slot-grid">
                  {settings.slots.map((slot) => (
                    <label className="choice" key={slot.id}>
                      <input type="radio" name="slotId" value={slot.id} checked={values.slotId === slot.id} onChange={() => set('slotId', slot.id)} />
                      <span>{formatSlot(slot)}</span>
                    </label>
                  ))}
                </div>
                {errors.slotId && <p className="field-error">{errors.slotId}</p>}
              </fieldset>
              </>
              )}

              <div className="span-2 stack" role="status" aria-live="polite">
                <button
                  type="button" className="btn btn-primary btn-block"
                  disabled={!addressComplete || quoting} onClick={() => setAsked(addressText)}
                >
                  {quoting ? 'Working out the delivery fee…' : ready ? 'Recalculate delivery fee' : 'Calculate delivery fee'}
                </button>
                {!addressComplete && (
                  <p className="field-hint">
                    Add your full address, city and pincode{method === 'india_post' ? ' and state' : ' and pin your door on the map'} first, then we will work out the delivery fee.
                  </p>
                )}
                {addressComplete && outdated && !quoting && (
                  <p className="notice">You changed your address. Please calculate the delivery fee again.</p>
                )}
                {!outdated && !quoting && quote !== null && (
                  <p className={quote.ok && quote.delivery.deliverable ? 'notice' : 'field-error'}>
                    {quote.ok ? quote.delivery.message : quote.message}
                  </p>
                )}
              </div>

              <Field id="note" label="Note for the baker (optional)" error={errors.note} className="span-2">
                <textarea className="textarea" maxLength={200} placeholder="Write “Happy birthday Aditi” on the cake" {...text('note')} />
              </Field>
            </div>
          </fieldset>

          <fieldset className="card checkout-block">
            <legend className="checkout-legend"><span>3</span> Pay with UPI</legend>
            <div className="stack" style={{ alignItems: 'center', textAlign: 'center' }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a fixed QR code from /public */}
              <img src="/photos/payment.jpeg" alt="UPI QR code for Ms. Crumbini Bakehouse" width={260} style={{ maxWidth: '100%', height: 'auto', borderRadius: 12 }} />
              <p>
                Scan with GPay, PhonePe, Paytm or any UPI app and pay <strong>{payText}</strong>.
              </p>
              {!ready && <p className="field-hint">The amount appears once the delivery fee is calculated above.</p>}
            </div>

            {!paid ? (
              <button type="button" className="btn btn-primary btn-block" disabled={!ready} onClick={() => setPaid(true)}>
                I&apos;ve made the payment
              </button>
            ) : (
              <div className="form-grid">
                <Field id="proof" label="Payment screenshot (required)" error={proofError || undefined} className="span-2">
                  <input
                    className="input" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="proof-status"
                    onChange={(e) => void onProof(e.target.files?.[0])}
                  />
                </Field>
                <p id="proof-status" className="field-hint span-2" role="status">
                  {uploading ? 'Uploading your screenshot…' : proofUrl ? `Screenshot added: ${proofName}` : 'Add a screenshot of the payment so we can check it.'}
                </p>
                <Field id="utr" label="UTR / reference number (optional)" className="span-2">
                  <input
                    className="input" inputMode="text" autoComplete="off" maxLength={30}
                    name="utr" value={values.utr} onChange={(e) => set('utr', e.target.value)}
                  />
                </Field>
                <a className="btn span-2" href={whatsapp} target="_blank" rel="noreferrer">Send to WhatsApp</a>
                <p className="field-hint span-2">
                  You can also send the screenshot on WhatsApp. We confirm your order once we have checked the payment.
                </p>
              </div>
            )}
          </fieldset>
        </div>

        <aside className="card summary" aria-labelledby="summary-title">
          <h2 id="summary-title" className="summary-title">Order summary</h2>
          <ul className="summary-lines">
            {lines.map((line) => (
              <li key={line.key}>
                <span>
                  {line.quantity} × {line.product.name}
                  {line.label && <small>{line.label}</small>}
                </span>
                <strong>{formatMoney(line.unitPrice * line.quantity)}</strong>
              </li>
            ))}
          </ul>
          <Link href="/cart" className="text-link">Edit your bag</Link>

          <div className="field">
            <label htmlFor="coupon">Coupon code</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="coupon" className="input" value={couponInput} maxLength={24} autoComplete="off"
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              />
              <button
                type="button" className="btn" disabled={!couponInput.trim()}
                onClick={() => setCouponCode(couponInput.trim())}
              >
                Apply
              </button>
            </div>
            <div role="status">
              {couponCode && asked === null && (
                <span className="field-hint">We will apply {couponCode} when you calculate the delivery fee.</span>
              )}
              {couponNote && (couponNote.ok
                ? <span className="field-hint">{couponNote.code} applied: {couponNote.label}.</span>
                : <span className="field-error">{couponNote.message}</span>)}
            </div>
            {couponCode && (
              <button type="button" className="text-link" onClick={() => { setCouponCode(''); setCouponInput('') }}>
                Remove code
              </button>
            )}
          </div>

          <OrderTotals totals={totals} settings={settings} deliveryText={deliveryText} />
          <div role="alert">{failure && <p className="form-error">{failure}</p>}</div>
          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={placing || quoting || uploading}>
            {ready ? `Place order · ${formatMoney(totals.total)}` : 'Place order'}
          </button>
          <p className="field-hint">We confirm your order after we check your payment.</p>
        </aside>
      </form>
    </>
  )
}
