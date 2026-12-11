import { CheckoutSkeleton } from '@/components/Loading'

export default function Loading() {
  return (
    <div className="container page-narrow route-loading">
      <p className="eyebrow">Last step, promise</p>
      <h1 className="page-title">Checkout</h1>
      <CheckoutSkeleton />
    </div>
  )
}
