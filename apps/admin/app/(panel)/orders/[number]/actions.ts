'use server'

import { revalidatePath } from 'next/cache'
import type { Courier } from '@crumbini/core'
import { InputError, advanceOrder, getAdminOrder, cancelOrder, noteOrderEvent, setCourier, setTracking, verifyPayment } from '@crumbini/db'
import { requireAdmin } from '@/lib/auth'
import { paymentVerifiedEmail, sendMail } from '@/lib/mail'
import { attempt, text } from '@/lib/form'
import type { FormState } from '@/lib/form-state'

// Every action checks the sign-in itself: anyone can send a request to an action.
async function run(work: (by: string) => Promise<void>, done: string): Promise<FormState> {
  const admin = await requireAdmin()
  const state = await attempt(() => work(admin.email), done)
  revalidatePath('/', 'layout')
  return state
}

export async function moveOn(number: string, from: string, target?: string): Promise<FormState> {
  return run((by) => advanceOrder(number, from, by, target), 'Status updated.')
}

export async function cancel(number: string, from: string): Promise<FormState> {
  return run((by) => cancelOrder(number, from, by), 'Order cancelled.')
}

export async function chooseCourier(number: string, _previous: FormState, data: FormData): Promise<FormState> {
  return run(
    (by) => setCourier(number, text(data, 'courier') as Courier, by, {
      acknowledged: data.get('acknowledged') === 'on',
    }),
    'Delivery option saved.',
  )
}

export async function saveTracking(number: string, _previous: FormState, data: FormData): Promise<FormState> {
  return run((by) => setTracking(number, text(data, 'tracking'), by), 'Tracking saved.')
}

const storefront = () => process.env.STOREFRONT_URL?.replace(/\/$/, '') || 'http://localhost:3000'

async function emailConfirmation(number: string, by: string, order: Parameters<typeof paymentVerifiedEmail>[0], token: string) {
  const result = await sendMail(order.customer.email, paymentVerifiedEmail(order, `${storefront()}/orders/${token}`))
  await noteOrderEvent(number, result.sent ? `Confirmation emailed to ${order.customer.email}` : `Email not sent: ${result.reason}`, by)
  return result
}

/** Marks the payment verified, then emails the customer. The email never blocks the verification. */
export async function verify(number: string): Promise<FormState> {
  const admin = await requireAdmin()
  let message = 'Payment verified.'
  const state = await attempt(async () => {
    const { order, changed } = await verifyPayment(number, admin.email)
    if (!changed) return
    const result = await emailConfirmation(number, admin.email, order, order.trackingToken)
    message = result.sent
      ? 'Payment verified and the customer was emailed.'
      : `Payment verified. ${result.reason} Send the WhatsApp message instead.`
  }, 'Payment verified.')
  revalidatePath('/', 'layout')
  return state.error ? state : { done: message }
}

export async function resendEmail(number: string): Promise<FormState> {
  const admin = await requireAdmin()
  let message = 'Email sent.'
  const state = await attempt(async () => {
    const order = await getAdminOrder(number)
    if (!order || order.paymentStatus !== 'verified') throw new InputError('Verify the payment first.')
    const result = await emailConfirmation(number, admin.email, order, order.trackingToken)
    if (!result.sent) throw new InputError(result.reason)
  }, message)
  revalidatePath('/', 'layout')
  return state
}
