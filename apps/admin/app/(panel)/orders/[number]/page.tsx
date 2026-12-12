import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  COURIER_LABELS, ORDER_STATUS_INFO, advanceBlocker, canCancel, canChangeCourier,
  formatDeliveryDate, formatMoney, formatSlot, laterStatuses, nextStatus, normaliseOrderId, whatsappUrl,
} from '@crumbini/core'
import { getAdminOrder } from '@crumbini/db'
import { ActionForm } from '@/components/ActionForm'
import { AutoRefresh } from '@/components/AutoRefresh'
import { Field } from '@/components/Field'
import { PageHead, SectionHead } from '@/components/Heads'
import { CopyButton } from '@/components/CopyButton'
import { CourierForm } from '@/components/CourierForm'
import { requireAdmin } from '@/lib/auth'
import { kitchenStamp } from '@/lib/dates'
import { cancel, chooseCourier, moveOn, resendEmail, saveTracking, verify } from './actions'

export const metadata: Metadata = { title: 'Order' }

export default async function OrderPage({ params }: PageProps<'/orders/[number]'>) {
  await requireAdmin()
  const order = await getAdminOrder(normaliseOrderId((await params).number))
  if (!order) notFound()

  const { delivery } = order
  const next = nextStatus(order.status)
  // Staff only ever press "On the way", then "Delivered". The quieter kitchen steps stay out of the way.
  const moves = laterStatuses(order.status)
    .filter((target) => target === 'out_for_delivery' || target === 'delivered')
    .slice(0, 1)
    .map((target) => ({ target, blocker: advanceBlocker(order, target) }))
  const address = [order.address.line, order.address.city, order.address.district, order.address.state, order.address.pincode, order.address.country]
    .filter(Boolean)
    .join(', ')
  const storefront = process.env.STOREFRONT_URL?.replace(/\/$/, '') || 'http://localhost:3000'
  const verified = order.paymentStatus === 'verified'
  const thanks = whatsappUrl(
    `91${order.customer.phone}`,
    `Hi ${order.customer.name}! We have received your payment of ${formatMoney(order.totals.total)} for order ${order.id}. ` +
    `Your order is confirmed. Track it here: ${storefront}/orders/${order.trackingToken}`,
  )

  const facts: [string, string][] = [
    ['Customer', order.customer.name],
    ['Mobile', order.customer.phone],
    ['Email', order.customer.email],
    ['Address', address],
    ['Pincode', order.address.pincode],
    ...(order.pin ? [['Delivery pin', `https://www.google.com/maps?q=${order.pin.lat},${order.pin.lng}`] as [string, string]] : []),
    ["Customer's tracking link", `${storefront}/orders/${order.trackingToken}`],
  ]

  return (
    <>
      <AutoRefresh seconds={15} />
      <Link href="/" className="back">← Back to orders</Link>
      <PageHead
        title={order.id}
        info="Everything about one order. Work down the right-hand side: verify the payment, choose how it travels, add tracking, then move the status along. The customer is emailed at each step."
      >
        <span className="tag">{ORDER_STATUS_INFO[order.status].label}</span>
        <span className={verified ? 'tag tag-good' : 'tag tag-alert'}>{verified ? 'Payment verified' : 'Payment not verified'}</span>
      </PageHead>

      <div className="order-layout">
        <div className="stack">
          <section className="card stack" aria-labelledby="box-title">
            <SectionHead id="box-title" title="What to bake" info="The treats, the choices the customer picked (such as Eggless) and when they are due." />
            <p>
              {order.slot
                ? <>For <strong>{formatDeliveryDate(order.slot.date)}, {formatSlot(order.slot)}</strong></>
                : <>To be posted. No delivery date was promised.</>}
            </p>
            <ul className="lines">
              {order.lines.map((line, i) => (
                <li key={i}>
                  <span>
                    <strong>{line.quantity} × {line.name}</strong>
                    {line.selectionLabel && <small>{line.selectionLabel}</small>}
                    {line.vehicle === 'car' && <small>Needs a car</small>}
                  </span>
                  <span>{formatMoney(line.unitPrice * line.quantity)}</span>
                </li>
              ))}
            </ul>
            {order.note && <p className="warning">Note for the baker: {order.note}</p>}
            <dl className="sums">
              <div><dt>Subtotal</dt><dd>{formatMoney(order.totals.subtotal)}</dd></div>
              {order.totals.discount > 0 && (
                <div><dt>Coupon {order.coupon}</dt><dd>−{formatMoney(order.totals.discount)}</dd></div>
              )}
              <div>
                <dt>Delivery{order.distanceKm !== null ? ` (${order.distanceKm} km)` : ''}</dt>
                <dd>{formatMoney(order.totals.delivery)}</dd>
              </div>
              <div><dt>Taxes</dt><dd>{formatMoney(order.totals.tax)}</dd></div>
              {order.totals.rounding !== 0 && (
                <div><dt>Rounding</dt><dd>{formatMoney(order.totals.rounding)}</dd></div>
              )}
              <div><dt>Total (UPI)</dt><dd>{formatMoney(order.totals.total)}</dd></div>
            </dl>
          </section>

          <section className="card stack" aria-labelledby="send-title">
            <SectionHead id="send-title" title="Where it goes" info="The customer’s details and address. Use Copy to paste them into Porter or onto the parcel." />
            <dl className="facts">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                  <dd><CopyButton value={value} label={label.toLowerCase()} /></dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="card stack" aria-labelledby="history-title">
            <SectionHead id="history-title" title="History" info="Every change to this order, who made it and when, including emails sent to the customer." />
            <ul className="lines">
              {order.history.map((entry, i) => (
                <li key={i}>
                  <span>{entry.event}<small>{entry.by}</small></span>
                  <span>{kitchenStamp(entry.at)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="stack">
          <section className="card stack" aria-labelledby="pay-title">
            <SectionHead id="pay-title" title="Payment" info="Customers pay by UPI and upload a screenshot. Check the amount and UTR in your bank app before verifying: verifying emails the customer that the order is confirmed." />
            <p>
              Customer says they paid <strong>{formatMoney(order.totals.total)}</strong>.
              {order.utr ? <> UTR: <strong>{order.utr}</strong></> : <> No UTR given.</>}
            </p>
            {order.proofUrl ? (
              <a href={order.proofUrl} target="_blank" rel="noreferrer noopener">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={order.proofUrl} alt={`Payment screenshot for ${order.id}`} style={{ maxWidth: '100%', maxHeight: 420, borderRadius: 8 }} />
              </a>
            ) : <p className="warning">No screenshot was saved for this order.</p>}
            <p className="muted">Check the amount and UTR in your bank app before verifying.</p>
            {verified ? (
              <>
                <p>Verified{order.verifiedBy ? ` by ${order.verifiedBy}` : ''}{order.verifiedAt ? ` · ${kitchenStamp(order.verifiedAt)}` : ''}.</p>
                <a className="btn btn-sm btn-primary" href={thanks} target="_blank" rel="noreferrer noopener">
                  Send WhatsApp confirmation
                </a>
                <ActionForm submit="Email the confirmation again" action={resendEmail.bind(null, order.id)} />
              </>
            ) : order.status === 'cancelled' ? null : (
              <ActionForm
                primary submit="Mark payment verified"
                confirm={{
                  title: `Mark ${formatMoney(order.totals.total)} as received?`,
                  body: `Only do this once the money is in your account. ${order.customer.name} will be emailed that order ${order.id} is confirmed.`,
                  confirm: 'Yes, payment received',
                }}
                action={verify.bind(null, order.id)}
              />
            )}
          </section>

          <section className="card stack" aria-labelledby="status-title">
            <SectionHead id="status-title" title="Status" info="After the payment is verified, press “On the way” when the parcel is handed to Porter or India Post. The customer gets an email saying who has it, with the tracking. Press “Delivered” once it arrives." />
            {next ? (
              <>
                {verified && order.status !== 'out_for_delivery' && (
                  <p className="muted">
                    {delivery.trackingUrl || delivery.consignmentNumber
                      ? 'The email tells the customer who has the parcel and includes the tracking.'
                      : 'Add the tracking below first, so it goes in the customer’s email.'}
                  </p>
                )}
                {moves.map(({ target, blocker }, i) => blocker ? (
                  <p key={target}><strong>{ORDER_STATUS_INFO[target].label}:</strong> {blocker}</p>
                ) : (
                  <ActionForm
                    key={`${order.status}-${target}`} primary={i === 0}
                    submit={`Mark as “${ORDER_STATUS_INFO[target].label}”`}
                    action={moveOn.bind(null, order.id, order.status, target)}
                  />
                ))}
              </>
            ) : (
              <p>This order is {ORDER_STATUS_INFO[order.status].label.toLowerCase()}.</p>
            )}
            {canCancel(order.status) && (
              <ActionForm
                submit="Cancel this order"
                danger
                confirm={{
                  title: `Cancel order ${order.id}?`,
                  body: `${order.customer.name} will be told it is cancelled. This cannot be undone. Refund any payment yourself.`,
                  confirm: 'Cancel order',
                  danger: true,
                }}
                action={cancel.bind(null, order.id, order.status)}
              />
            )}
          </section>

          <section className="card stack" aria-labelledby="courier-title">
            <SectionHead id="courier-title" title="Delivery option" info="How the parcel travels: Porter for Bengaluru addresses, India Post for anywhere in India. The customer picked one; you can change it here." />
            {canChangeCourier(order.status) ? (
              <CourierForm
                order={{ area: order.area, slot: order.slot, lines: order.lines, delivery }}
                action={chooseCourier.bind(null, order.id)}
              />
            ) : (
              <p>{delivery.courier ? COURIER_LABELS[delivery.courier] : 'None chosen'} (can no longer change)</p>
            )}
          </section>

          {delivery.courier && order.status !== 'cancelled' && (
            <section className="card stack" aria-labelledby="tracking-title">
              <SectionHead id="tracking-title" title="Tracking" info="Paste the Porter link or the India Post consignment number. The customer sees it on their order page." />
              <p className="muted">
                {delivery.courier === 'porter'
                  ? 'Book in the Porter app, then paste the tracking link here.'
                  : 'Post the parcel, then enter the consignment number here.'}
              </p>
              <ActionForm
                key={delivery.courier} className="stack" primary submit="Save tracking"
                action={saveTracking.bind(null, order.id)}
              >
                <Field name="tracking" label={delivery.courier === 'porter' ? 'Porter tracking link' : 'India Post consignment number'}>
                  <input
                    id="tracking" name="tracking" className="input" autoComplete="off"
                    defaultValue={delivery.courier === 'porter' ? delivery.trackingUrl : delivery.consignmentNumber}
                  />
                </Field>
              </ActionForm>
            </section>
          )}
        </div>
      </div>
    </>
  )
}
