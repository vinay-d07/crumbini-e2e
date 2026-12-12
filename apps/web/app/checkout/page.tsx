import type { Metadata } from 'next'
import { CheckoutForm } from '@/components/CheckoutForm'
import { pageMeta } from '@/lib/site'

export const metadata: Metadata = pageMeta({
  title: 'Checkout',
  description: 'Choose your delivery date and slot, then pay.',
  path: '/checkout',
  index: false,
})

export default function CheckoutPage() {
  return (
    <div className="container page-narrow">
      <p className="eyebrow">Last step, promise</p>
      <h1 className="page-title">Checkout</h1>
      <CheckoutForm />
    </div>
  )
}
