import 'server-only'
import { formatDeliveryDate, formatMoney, formatSlot, storeSettings, type Order, type OrderStatus } from '@crumbini/core'

export type MailResult = { sent: true } | { sent: false; reason: string }
export type Message = { subject: string; text: string; html: string }

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// ---------- Layout ----------
// Email apps ignore stylesheets, so everything is a table with inline styles.

const COLOR = { cocoa: '#623932', red: '#d12914', pink: '#fad9e8', cream: '#fffaf6', page: '#fcf7f3', muted: '#7d645e', line: '#efe3dc' }
const FONT = "'Helvetica Neue',Helvetica,Arial,sans-serif"
// A file in the storefront's public folder: Brevo cannot embed images inside the email.
const logoUrl = () => `${(process.env.STOREFRONT_URL ?? 'http://localhost:3000').replace(/\/$/, '')}/email-logo.png`

type Block = { preheader: string; heading: string; intro: string; body: string; button?: { label: string; url: string } }

function layout({ preheader, heading, intro, body, button }: Block): string {
  const cta = button
    ? `<tr><td align="center" style="padding:8px 32px 28px">
<a href="${escape(button.url)}" style="display:inline-block;background:${COLOR.red};color:#ffffff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 30px;border-radius:999px">${escape(button.label)}</a></td></tr>`
    : ''
  return `<!doctype html>
<html lang="en"><body style="margin:0;padding:0;background:${COLOR.page}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escape(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLOR.page};padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:24px;overflow:hidden;font-family:${FONT};color:${COLOR.cocoa}">
<tr><td align="center" style="background:${COLOR.pink};padding:26px 24px">
<img src="${escape(logoUrl())}" width="180" alt="Ms. Crumbini Bakehouse" style="display:block;border:0;width:180px;height:auto"></td></tr>
<tr><td style="padding:32px 32px 8px">
<h1 style="margin:0 0 12px;font-size:26px;line-height:1.2;color:${COLOR.red}">${escape(heading)}</h1>
<p style="margin:0;font-size:16px;line-height:1.6">${intro}</p></td></tr>
${body}
${cta}
<tr><td style="background:${COLOR.cocoa};padding:22px 32px;text-align:center;font-size:13px;line-height:1.6;color:${COLOR.pink}">
Questions? WhatsApp us on <strong>${escape(storeSettings.contact.phone)}</strong><br>
Ms. Crumbini Bakehouse &middot; Life happens. Eat crumbs.</td></tr>
</table></td></tr></table></body></html>`
}

const row = (label: string, value: string, strong = false) =>
  `<tr><td style="padding:4px 0;color:${COLOR.muted}">${escape(label)}</td>
<td align="right" style="padding:4px 0;${strong ? `font-weight:700;font-size:17px;color:${COLOR.cocoa}` : ''}">${value}</td></tr>`

/** The order card: items, totals, and where and when it goes. */
function orderCard(order: Order): string {
  const items = order.lines.map((l) => `<tr>
<td style="padding:10px 0;border-bottom:1px solid ${COLOR.line};font-size:15px">
<strong>${l.quantity} &times; ${escape(l.name)}</strong>${l.selectionLabel ? `<br><span style="color:${COLOR.muted};font-size:13px">${escape(l.selectionLabel)}</span>` : ''}</td>
<td align="right" valign="top" style="padding:10px 0;border-bottom:1px solid ${COLOR.line};font-size:15px">${formatMoney(l.unitPrice * l.quantity)}</td></tr>`).join('')
  const { totals } = order
  const sums = [
    row('Subtotal', formatMoney(totals.subtotal)),
    totals.discount > 0 ? row('Discount', `&minus;${formatMoney(totals.discount)}`) : '',
    row('Delivery', totals.delivery > 0 ? formatMoney(totals.delivery) : 'Free'),
    row('Taxes', formatMoney(totals.tax)),
    totals.rounding !== 0 ? row('Rounding', formatMoney(totals.rounding)) : '',
    row('Total', formatMoney(totals.total), true),
  ].join('')
  const where = [order.address.line, order.address.city, order.address.district, order.address.pincode].filter(Boolean).join(', ')
  return `<tr><td style="padding:20px 32px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLOR.cream};border:1px solid ${COLOR.line};border-radius:16px">
<tr><td style="padding:18px 20px">
<p style="margin:0 0 4px;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:${COLOR.muted}">Order</p>
<p style="margin:0 0 12px;font-size:18px;font-weight:700">${escape(order.id)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items}</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px;font-size:14px">${sums}</table>
<p style="margin:14px 0 0;font-size:14px;line-height:1.6"><strong>${order.slot ? 'Arriving' : 'Delivery'}:</strong> ${escape(deliveryWhen(order))}<br>
${where ? `<strong>To:</strong> ${escape(where)}` : ''}</p>
</td></tr></table></td></tr>`
}

const describeLines = (order: Order) =>
  order.lines.map((l) => `${l.quantity} x ${l.name}${l.selectionLabel ? ` (${l.selectionLabel})` : ''}`)

const deliveryWhen = (order: Order) =>
  order.slot
    ? `${formatDeliveryDate(order.slot.date)}, ${formatSlot(order.slot)}`
    : 'We will post it and share the tracking details with you.'

/** One shared shell so every customer email looks the same. */
function customerEmail(order: Order, o: { heading: string; intro: string; subject: string; trackingUrl: string; button?: string }): Message {
  const text = [
    `Hi ${order.customer.name},`,
    '',
    o.intro,
    '',
    ...describeLines(order),
    '',
    `Total: ${formatMoney(order.totals.total)}`,
    `Delivery: ${deliveryWhen(order)}`,
    `Track your order: ${o.trackingUrl}`,
    '',
    `Questions? WhatsApp us on ${storeSettings.contact.phone}.`,
    'Ms. Crumbini Bakehouse',
  ].join('\n')
  const html = layout({
    preheader: o.intro,
    heading: o.heading,
    intro: `Hi ${escape(order.customer.name)},<br>${escape(o.intro)}`,
    body: orderCard(order),
    button: { label: o.button ?? 'Track your order', url: o.trackingUrl },
  })
  return { subject: o.subject, text, html }
}

/** The message sent when the payment has been checked. */
export function paymentVerifiedEmail(order: Order, trackingUrl: string): Message {
  return customerEmail(order, {
    heading: 'Payment received 🎉',
    intro: `Thank you! We have received your payment of ${formatMoney(order.totals.total)} for order ${order.id}, and your order is confirmed.`,
    subject: `Payment received for order ${order.id}`,
    trackingUrl,
  })
}

/** Sent to the customer the moment they place an order. */
export function orderPlacedEmail(order: Order, trackingUrl: string): Message {
  return customerEmail(order, {
    heading: 'We got your order 🧁',
    intro: `Thank you! Your order ${order.id} is in. We will check your payment and email you as soon as it is confirmed.`,
    subject: `We got your order ${order.id}`,
    trackingUrl,
  })
}

type StatusCopy = { heading: string; intro: (order: Order) => string; subject: (id: string) => string }

/** What the "on the way" email says depends on who is carrying the parcel. */
function handoverIntro(order: Order): string {
  const { courier, trackingUrl, consignmentNumber } = order.delivery
  if (courier === 'porter') {
    return `Good news! Your order ${order.id} has been handed to our delivery partner, Porter, and a rider is bringing it to you now.` +
      (trackingUrl ? ` Follow the rider live here: ${trackingUrl}` : ' Please keep your phone handy in case the rider calls.')
  }
  if (courier === 'india_post') {
    return `Good news! Your order ${order.id} has been packed and handed to our delivery partner, India Post, and is on its way to you by post.` +
      (consignmentNumber
        ? ` Your consignment number is ${consignmentNumber}. You can track it on the India Post website (indiapost.gov.in).`
        : ' We will share the consignment number on your order page.')
  }
  return `Good news! Your order ${order.id} has been handed to our delivery partner and is on its way to you.`
}

const STATUS_COPY: Partial<Record<OrderStatus, StatusCopy>> = {
  packed: {
    heading: 'Your order is ready 🎀',
    intro: (order) => `Order ${order.id} is boxed with love and ready to go.`,
    subject: (id) => `Order ${id} is ready`,
  },
  out_for_delivery: {
    heading: 'On the way 🛵',
    intro: handoverIntro,
    subject: (id) => `Order ${id} is on the way`,
  },
  delivered: {
    heading: 'Delivered 🎉',
    intro: (order) => `Order ${order.id} has been delivered. Life happened. Now eat crumbs!`,
    subject: (id) => `Order ${id} was delivered`,
  },
  cancelled: {
    heading: 'Order cancelled',
    intro: (order) => `Order ${order.id} has been cancelled. If this is a surprise, WhatsApp us and we will sort it out.`,
    subject: (id) => `Order ${id} was cancelled`,
  },
}

/** Sent when an order reaches a step the customer cares about. Returns null for the quiet steps. */
export function statusEmail(order: Order, trackingUrl: string): Message | null {
  const copy = STATUS_COPY[order.status]
  if (!copy) return null
  return customerEmail(order, {
    heading: order.status === 'out_for_delivery' && order.delivery.courier === 'india_post' ? 'Posted 📦' : copy.heading,
    intro: copy.intro(order),
    subject: copy.subject(order.id),
    trackingUrl,
    button: order.status === 'cancelled' ? 'View your order' : 'Track your order',
  })
}

/** Tells the owner that a new order needs its payment checked. */
export function ownerNewOrderEmail(order: Order): Message {
  const text = [
    `New order ${order.id}`,
    `${order.customer.name}, ${order.customer.phone}, ${order.customer.email}`,
    '',
    ...describeLines(order),
    '',
    `Total: ${formatMoney(order.totals.total)}`,
    `Delivery: ${deliveryWhen(order)}`,
    '',
    'Open the admin panel to verify the payment.',
  ].join('\n')
  const html = layout({
    preheader: `${order.customer.name} ordered ${formatMoney(order.totals.total)}`,
    heading: `New order ${order.id}`,
    intro: `<strong>${escape(order.customer.name)}</strong><br>${escape(order.customer.phone)} &middot; ${escape(order.customer.email)}<br>Open the admin panel to verify the payment.`,
    body: orderCard(order),
  })
  return { subject: `New order ${order.id} - ${formatMoney(order.totals.total)}`, text, html }
}

/** Where owner alerts go: OWNER_EMAIL if set, otherwise the contact email in the store settings. */
export const ownerAddress = () => process.env.OWNER_EMAIL?.trim() || storeSettings.contact.email

/** Sends through Brevo's HTTPS API, because the host blocks SMTP ports. OWNER_EMAIL must be a verified sender in Brevo. */
export async function sendMail(to: string, message: Message): Promise<MailResult> {
  const apiKey = process.env.BREVO_APIKEY?.trim()
  const sender = process.env.OWNER_EMAIL?.trim()
  if (!apiKey || !sender) return { sent: false, reason: 'Email is not set up yet (BREVO_APIKEY and OWNER_EMAIL).' }
  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: 'Ms. Crumbini', email: sender },
        to: [{ email: to }],
        subject: message.subject,
        htmlContent: message.html,
        textContent: message.text,
      }),
      // A slow mail service must not hold up checkout.
      signal: AbortSignal.timeout(10_000),
    })
    if (response.ok) return { sent: true }
    console.error('Email failed:', response.status, await response.text())
    return { sent: false, reason: `Brevo refused the email (error ${response.status}).` }
  } catch (error) {
    console.error('Email failed:', error instanceof Error ? error.message : error)
    return { sent: false, reason: 'Brevo did not answer.' }
  }
}
