'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { ORDER_STATUS_INFO, formatDeliveryDate, formatMoney, normaliseOrderId, normalisePhone } from '@crumbini/core'
import { ArrowRightIcon, EmptyState, Shot } from '@crumbini/ui'
import { lookupOrder, orderSummaries, type OrderSummaries } from '@/lib/actions'
import { readOrderTokens } from '@/lib/order-history'
import { Field, fieldProps } from './Field'
import { Spinner } from './Loading'
import { Skeleton } from './Skeleton'

export function OrdersView() {
  const router = useRouter()
  const [recent, setRecent] = useState<OrderSummaries | null>(null)
  const [id, setId] = useState('')
  const [phone, setPhone] = useState('')
  const [errors, setErrors] = useState<{ id?: string; phone?: string; form?: string }>({})
  const [finding, setFinding] = useState(false)

  const load = () => {
    setRecent(null)
    const tokens = readOrderTokens()
    if (tokens.length === 0) return setRecent({ ok: true, orders: [] })
    orderSummaries(tokens).then(setRecent, () => setRecent({ ok: false }))
  }
  useEffect(load, [])

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (finding) return
    const number = normaliseOrderId(id)
    const found = {
      id: number ? undefined : 'Enter your order ID, for example MC-7K3F9QXA.',
      phone: /^[6-9]\d{9}$/.test(normalisePhone(phone))
        ? undefined
        : 'Enter a 10-digit mobile number, e.g. 98765 43210.',
    }
    setErrors(found)
    if (found.id || found.phone) return
    setFinding(true)
    const result = await lookupOrder(number, phone).catch(
      () => ({ ok: false as const, message: 'We could not reach the kitchen. Please try again.' }),
    )
    if (result.ok) return router.push(`/orders/${result.token}`)
    setErrors({ form: result.message })
    setFinding(false)
  }

  return (
    <>
      <form className="lookup" onSubmit={onSubmit} noValidate>
        <Field id="order-id" label="Order ID" error={errors.id}>
          <input
            className="input" autoComplete="off" autoCapitalize="characters" placeholder="MC-XXXXXXXX"
            {...fieldProps('order-id', errors.id)}
            value={id}
            onChange={(e) => { setId(e.target.value); setErrors({}) }}
          />
        </Field>
        <Field id="order-phone" label="Mobile number on the order" error={errors.phone}>
          <input
            className="input" type="tel" inputMode="tel" autoComplete="tel-national"
            {...fieldProps('order-phone', errors.phone)}
            value={phone}
            onChange={(e) => { setPhone(e.target.value); setErrors({}) }}
          />
        </Field>
        <button type="submit" className="btn btn-primary" disabled={finding}>
          {finding && <Spinner />}
          Find my order
        </button>
      </form>
      <div role="alert">{errors.form && <p className="form-error">{errors.form}</p>}</div>

      {recent === null ? (
        <div className="subhead"><Skeleton rows={2} label="Loading your orders" /></div>
      ) : !recent.ok ? (
        <EmptyState art="grumpy" title="Something went wrong" text="We couldn’t load your recent orders.">
          <button type="button" className="btn btn-primary" onClick={load}>Try again</button>
        </EmptyState>
      ) : recent.orders.length === 0 ? (
        <EmptyState art="munch" title="No orders yet" text="Once you order, you can follow it here from oven to doorstep.">
          <Link href="/menu" className="btn btn-primary">Place your first order</Link>
        </EmptyState>
      ) : (
        <>
          <h2 className="subhead">Recent orders on this device</h2>
          <ul className="order-list">
            {recent.orders.map(({ token, order }) => (
              <li key={order.id}>
                <Link href={`/orders/${token}`} className="order-row">
                  <div className="order-row-thumbs">
                    {order.lines.slice(0, 3).map((line, i) => (
                      <Shot key={i} art={line.art} tone={line.tone} photo={line.photo} />
                    ))}
                  </div>
                  <div className="order-row-info">
                    <strong>{order.id}</strong>
                    <span>
                      {ORDER_STATUS_INFO[order.status].label} ·{' '}
                      {order.slot ? formatDeliveryDate(order.slot.date) : 'By post'}
                    </span>
                    {order.status !== 'cancelled' && (
                      <span className={order.paymentStatus === 'verified' ? 'pay-badge is-verified' : 'pay-badge is-waiting'}>
                        {order.paymentStatus === 'verified' ? 'Payment verified' : 'Payment being checked'}
                      </span>
                    )}
                  </div>
                  <span className="order-row-total">{formatMoney(order.totals.total)}</span>
                  <ArrowRightIcon className="order-row-arrow" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
