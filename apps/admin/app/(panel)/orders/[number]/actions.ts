'use server'

import { revalidatePath } from 'next/cache'
import type { Courier } from '@crumbini/core'
import { InputError, advanceOrder, getAdminOrder, cancelOrder, setCourier, setTracking, verifyPayment } from '@crumbini/db'
import { requireAdmin } from '@/lib/auth'
import { paymentVerifiedEmail, statusEmail } from '@/lib/mail'
import { queueEmail, sendAndRecord } from '@/lib/order-mail'
import { attempt, text } from '@/lib/form'
import type { FormState } from '@/lib/form-state'

const storefront = () => process.env.STOREFRONT_URL?.replace(/\/$/, '') || 'http://localhost:3000'

// Every action checks the sign-in itself: anyone can send a request to an action.
async function run(work: (by: string) => Promise<void>, done: string): Promise<FormState> {
  const admin = await requireAdmin()
  const state = await attempt(() => work(admin.email), done)
  revalidatePath('/', 'layout')
  return state
}

/** Emails the customer about the order's new status. Quiet steps send nothing; a failure never blocks the change. */
async function emailStatus(number: string, by: string) {
  const order = await getAdminOrder(number)
  if (!order) return
  const message = statusEmail(order, `${storefront()}/orders/${order.trackingToken}`)
  if (!message) return
  await queueEmail({ number, by, label: 'Status update', to: order.customer.email, message })
}

export async function moveOn(number: string, from: string, target?: string): Promise<FormState> {
  return run(async (by) => {
    await advanceOrder(number, from, by, target)
    await emailStatus(number, by)
  }, 'Status updated.')
}

export async function cancel(number: string, from: string): Promise<FormState> {
  return run(async (by) => {
    await cancelOrder(number, from, by)
    await emailStatus(number, by)
  }, 'Order cancelled.')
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

const confirmation = (number: string, by: string, order: Parameters<typeof paymentVerifiedEmail>[0], token: string) => ({
  number, by, label: 'Payment confirmation', to: order.customer.email,
  message: paymentVerifiedEmail(order, `${storefront()}/orders/${token}`),
})

/** Marks the payment verified and queues the customer's email. */
export async function verify(number: string): Promise<FormState> {
  const admin = await requireAdmin()
  const state = await attempt(async () => {
    const { order, changed } = await verifyPayment(number, admin.email)
    if (changed) await queueEmail(confirmation(number, admin.email, order, order.trackingToken))
  }, 'Payment verified. The email is being sent: refresh to see the result in History.')
  revalidatePath('/', 'layout')
  return state
}

export async function resendEmail(number: string): Promise<FormState> {
  const admin = await requireAdmin()
  let message = 'Email sent.'
  const state = await attempt(async () => {
    const order = await getAdminOrder(number)
    if (!order || order.paymentStatus !== 'verified') throw new InputError('Verify the payment first.')
    // Waits for the answer (10 seconds at most), because the result is what the owner asked for.
    const result = await sendAndRecord(confirmation(number, admin.email, order, order.trackingToken))
    if (!result.sent) throw new InputError(result.reason)
  }, message)
  revalidatePath('/', 'layout')
  return state
}
