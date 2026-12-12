import Link from 'next/link'
import {
  COURIER_LABELS, ORDER_STATUS_INFO, ORDER_STEPS, formatDeliveryDate, formatMoney, formatSlot,
  storeSettings, whatsappUrl, type Order,
} from '@crumbini/core'
import { Art, CheckIcon, EmptyState, OrderTotals } from '@crumbini/ui'
import { RememberOrder } from './RememberOrder'

export function OrderTracker({ order, token, fresh }: { order: Order | null; token: string; fresh: boolean }) {
  if (order === null) {
    return (
      <EmptyState
        art="laugh" heading="h1" title="We can't find that order"
        text="Check the order ID in your confirmation email, or look through your recent orders."
      >
        <Link href="/orders" className="btn btn-primary">See my orders</Link>
      </EmptyState>
    )
  }

  const status = ORDER_STATUS_INFO[order.status]
  const current = (ORDER_STEPS as readonly string[]).indexOf(order.status)
  const verified = order.paymentStatus === 'verified'
  const nudge = whatsappUrl(
    storeSettings.contact.whatsapp,
    `Hi Ms. Crumbini! I have paid ${formatMoney(order.totals.total)} for order ${order.id}.${order.utr ? ` UTR: ${order.utr}.` : ''} Sending my payment screenshot here.`,
  )
  const { courier, trackingUrl, consignmentNumber } = order.delivery
  const address = [order.address.line, order.address.city, order.address.district, order.address.state, order.address.pincode, order.address.country]
    .filter(Boolean)
    .join(', ')

  return (
    <>
      <RememberOrder token={token} />
      {fresh && (
        <div className="fresh-banner" role="status">
          <strong>You&apos;ve got great taste!</strong>
          Order received. We are checking your payment and will confirm by email at {order.customer.email}.
        </div>
      )}
      <p className="eyebrow">Order {order.id}</p>
      <h1 className="page-title">{status.label}</h1>
      <div className="split">
        <div className="card tracker">
          <div className="tracker-hero">
            <Art name={status.art} />
            {status.blurb && <p>{status.blurb}</p>}
          </div>
          {current >= 0 && (
            <ol className="tracker-steps">
              {ORDER_STEPS.map((step, i) => {
                // A delivered order has nothing left in progress.
                const done = i < current || (i === current && order.status === 'delivered')
                const isCurrent = i === current && !done
                return (
                  <li
                    key={step}
                    className={done ? 'is-done' : isCurrent ? 'is-current' : undefined}
                    aria-current={isCurrent ? 'step' : undefined}
                  >
                    <span className="tracker-dot" aria-hidden="true">{done ? <CheckIcon size={18} /> : i + 1}</span>
                    <span className="tracker-label">{ORDER_STATUS_INFO[step].label}</span>
                    {done && <span className="sr-only">(done)</span>}
                  </li>
                )
              })}
            </ol>
          )}
          <dl className="order-meta">
            <div>
              <dt>Delivering to</dt>
              <dd>{order.customer.name}, {address}</dd>
            </div>
            {order.slot ? (
              <div>
                <dt>Slot</dt>
                <dd>{formatDeliveryDate(order.slot.date)}, {formatSlot(order.slot)}</dd>
              </div>
            ) : (
              <div>
                <dt>Delivery</dt>
                <dd>By post, outside Bengaluru</dd>
              </div>
            )}
            {courier && (
              <div>
                <dt>Delivery partner</dt>
                <dd>
                  {COURIER_LABELS[courier]}
                  {courier === 'porter' && trackingUrl && (
                    <>
                      {' · '}
                      <a className="text-link" href={trackingUrl} target="_blank" rel="noreferrer">
                        Track your delivery
                      </a>
                    </>
                  )}
                  {courier === 'india_post' && consignmentNumber && <> · Consignment number {consignmentNumber}</>}
                </dd>
              </div>
            )}
            <div>
              <dt>Payment</dt>
              <dd>
                UPI · {verified ? 'Payment verified. Thank you!' : 'We are checking your payment'}
                {!verified && (
                  <>
                    {' · '}
                    <a className="text-link" href={nudge} target="_blank" rel="noreferrer">Send to WhatsApp</a>
                  </>
                )}
              </dd>
            </div>
            {order.note && (
              <div>
                <dt>Note for the baker</dt>
                <dd>{order.note}</dd>
              </div>
            )}
          </dl>
        </div>

        <aside className="card summary" aria-labelledby="box-title">
          <h2 id="box-title" className="summary-title">What&apos;s in the box</h2>
          <ul className="summary-lines">
            {order.lines.map((line, i) => (
              <li key={i}>
                <span>
                  {line.quantity} × {line.name}
                  {line.selectionLabel && <small>{line.selectionLabel}</small>}
                </span>
                <strong>{formatMoney(line.unitPrice * line.quantity)}</strong>
              </li>
            ))}
          </ul>
          <OrderTotals
            totals={order.totals}
            // The saved totals are final, so no "add more for free delivery" prompt.
            settings={{ ...storeSettings, freeDeliveryAbove: 0 }}
          />
          <Link href="/menu" className="btn btn-block">Order something else</Link>
        </aside>
      </div>
    </>
  )
}
