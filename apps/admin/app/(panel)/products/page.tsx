import type { Metadata } from 'next'
import Link from 'next/link'
import { formatMoney } from '@crumbini/core'
import { listCategories, listProducts, type ProductDoc } from '@crumbini/db'
import { EggMark } from '@crumbini/ui'
import { ActionForm } from '@/components/ActionForm'
import { PageHead } from '@/components/Heads'
import { requireAdmin } from '@/lib/auth'
import { deleteConfirm } from '@/lib/product-delete'
import { changeArchived, changeStock, removeProduct } from './actions'

export const metadata: Metadata = { title: 'Products' }

export default async function ProductsPage({ searchParams }: PageProps<'/products'>) {
  await requireAdmin()
  const showArchived = (await searchParams).view === 'archived'
  const [products, categories] = await Promise.all([listProducts(), listCategories()])
  const categoryName = (id: string) => {
    const category = categories.find((c) => c._id === id)
    return category ? `${category.name}${category.archived ? ' (archived)' : ''}` : id
  }
  const shown = products.filter((p) => p.archived === showArchived)
  const archivedCount = products.filter((p) => p.archived).length

  const flags = (p: ProductDoc) => [
    p.inStock ? null : 'Sold out',
    p.postable ? 'Postable' : null,
    p.vehicle === 'car' ? 'Car needed' : null,
  ].filter((flag) => flag !== null)

  return (
    <>
      <PageHead
        title="Products"
        info="Everything on the menu. Mark a product sold out for the day, archive it to take it off the menu without losing it, or delete it for good."
      >
        <Link href="/products/new" className="btn btn-primary btn-sm">Add a product</Link>
      </PageHead>
      <nav className="tabs" aria-label="Product status">
        <Link href="/products" className="chip" aria-current={showArchived ? undefined : 'page'}>
          On the menu ({products.length - archivedCount})
        </Link>
        <Link href="/products?view=archived" className="chip" aria-current={showArchived ? 'page' : undefined}>
          Archived ({archivedCount})
        </Link>
      </nav>
      {shown.length === 0 ? (
        <div className="empty">
          <strong>{showArchived ? 'Nothing is archived.' : 'No products yet.'}</strong>
          {!showArchived && <Link href="/products/new" className="btn btn-primary btn-sm">Add your first product</Link>}
        </div>
      ) : (
        <ul className="rows">
          {shown.map((p) => (
            <li key={p._id} className="row">
              <span className="product-name">
                {p.photoId && (
                  // eslint-disable-next-line @next/next/no-img-element -- a stored photo, already resized
                  <img src={`/photos/${p.photoId}`} alt="" className="thumb" />
                )}
                <span>
                  <strong>{p.name}</strong>
                  <small>{categoryName(p.category)}</small>
                  <EggMark product={p} />
                </span>
              </span>
              <span>{formatMoney(p.price)}</span>
              <span>
                {flags(p).map((flag) => (
                  <span key={flag} className={flag === 'Sold out' ? 'tag tag-alert' : 'tag'}>{flag} </span>
                ))}
              </span>
              <span className="row-actions">
                <Link href={`/products/${p._id}`} className="btn btn-sm" aria-label={`Edit ${p.name}`}>Edit</Link>
                {!p.archived && (
                  <ActionForm
                    key={`stock-${p.inStock}`}
                    submit={p.inStock ? 'Mark sold out' : 'Mark in stock'}
                    action={changeStock.bind(null, p._id, p.name, !p.inStock)}
                  />
                )}
                <ActionForm
                  submit={p.archived ? 'Restore' : 'Archive'}
                  danger={!p.archived}
                  confirm={p.archived ? undefined : {
                    title: `Archive ${p.name}?`,
                    body: 'It leaves the menu straight away. Past orders are not affected, and you can restore it later from the Archived tab.',
                    confirm: 'Archive it',
                    danger: true,
                  }}
                  action={changeArchived.bind(null, p._id, p.name, !p.archived)}
                />
                <ActionForm
                  submit="Delete"
                  danger
                  confirm={deleteConfirm(p.name)}
                  action={removeProduct.bind(null, p._id, false)}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
