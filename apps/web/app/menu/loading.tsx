export default function Loading() {
  return (
    <div className="container page-narrow route-loading" role="status">
      <span className="sr-only">Loading the menu</span>
      <div className="product-grid" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => <div className="skeleton-card" key={i} />)}
      </div>
    </div>
  )
}
