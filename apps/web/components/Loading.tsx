import { Art } from '@crumbini/ui'

/** A small spinning ring for buttons and status lines. */
export function Spinner() {
  return <span className="spinner" aria-hidden="true" />
}

/** The full loading screen shown while a page is on its way. */
export function LoadingScreen({ text = 'Warming up the oven…' }: { text?: string }) {
  return (
    <div className="container page-narrow route-loading loading-screen" role="status">
      <Art name="whisk" className="loading-art" />
      <p className="loading-text">{text}</p>
      <Spinner />
    </div>
  )
}

/** The shape of the checkout form, shown until the saved bag has been read. */
export function CheckoutSkeleton() {
  return (
    <div className="split" role="status">
      <span className="sr-only">Loading checkout</span>
      <div className="checkout-main" aria-hidden="true">
        {Array.from({ length: 3 }, (_, i) => <div className="skeleton-block" key={i} />)}
      </div>
      <div className="skeleton-block" aria-hidden="true" />
    </div>
  )
}
