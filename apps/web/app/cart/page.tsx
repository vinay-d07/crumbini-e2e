import type { Metadata } from 'next'
import { CartView } from '@/components/CartView'
import { pageMeta } from '@/lib/site'

export const metadata: Metadata = pageMeta({
  title: 'Your bag',
  description: 'The treats waiting in your Ms. Crumbini bag.',
  path: '/cart',
  index: false,
})

export default function CartPage() {
  return (
    <div className="container page-narrow">
      <p className="eyebrow">Almost yours</p>
      <h1 className="page-title">Your bag</h1>
      <CartView />
    </div>
  )
}
