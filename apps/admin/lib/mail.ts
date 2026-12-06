import 'server-only'
import nodemailer from 'nodemailer'
import { formatDeliveryDate, formatMoney, formatSlot, storeSettings, type Order } from '@crumbini/core'

export type MailResult = { sent: true } | { sent: false; reason: string }

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function transport() {
  const user = process.env.SMTP_USER?.trim()
  const pass = process.env.SMTP_PASS?.trim()
  if (!user || !pass) return null
  return {
    from: process.env.MAIL_FROM?.trim() || `Ms. Crumbini <${user}>`,
    mailer: nodemailer.createTransport({
      host: process.env.SMTP_HOST?.trim() || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT) || 465,
      secure: (Number(process.env.SMTP_PORT) || 465) === 465,
      auth: { user, pass },
    }),
  }
}

/** The message sent when the payment has been checked. */
export function paymentVerifiedEmail(order: Order, trackingUrl: string) {
  const when = order.slot
    ? `${formatDeliveryDate(order.slot.date)}, ${formatSlot(order.slot)}`
    : 'We will post it and share the tracking details with you.'
  const lines = order.lines.map((l) => `${l.quantity} x ${l.name}${l.selectionLabel ? ` (${l.selectionLabel})` : ''}`)
  const subject = `Payment received for order ${order.id}`
  const text = [
    `Hi ${order.customer.name},`,
    '',
    `Thank you! We have received your payment of ${formatMoney(order.totals.total)} for order ${order.id}, and your order is confirmed.`,
    '',
    ...lines,
    '',
    `Delivery: ${when}`,
    `Track your order: ${trackingUrl}`,
    '',
    `Questions? WhatsApp us on ${storeSettings.contact.phone}.`,
    'Ms. Crumbini Bakehouse',
  ].join('\n')
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#3b2a2a">
<h2 style="color:#b04a6b">Payment received 🎉</h2>
<p>Hi ${escape(order.customer.name)},</p>
<p>Thank you! We have received your payment of <strong>${formatMoney(order.totals.total)}</strong> for order <strong>${order.id}</strong>, and your order is confirmed.</p>
<ul>${lines.map((l) => `<li>${escape(l)}</li>`).join('')}</ul>
<p><strong>Delivery:</strong> ${escape(when)}</p>
<p><a href="${escape(trackingUrl)}" style="background:#b04a6b;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Track your order</a></p>
<p style="color:#7a6a6a">Questions? WhatsApp us on ${escape(storeSettings.contact.phone)}.<br>Ms. Crumbini Bakehouse</p></div>`
  return { subject, text, html }
}

export async function sendMail(to: string, message: { subject: string; text: string; html: string }): Promise<MailResult> {
  const config = transport()
  if (!config) return { sent: false, reason: 'Email is not set up yet (SMTP_USER and SMTP_PASS).' }
  try {
    await config.mailer.sendMail({ from: config.from, to, ...message })
    return { sent: true }
  } catch (error) {
    console.error('Email failed:', error instanceof Error ? error.message : error)
    return { sent: false, reason: 'The email could not be sent. Check the SMTP settings.' }
  }
}
