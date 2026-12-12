import type { Metadata } from 'next'
import Link from 'next/link'
import { formatMoney } from '@crumbini/core'
import { listHampers, listProducts } from '@crumbini/db'
import { ActionForm } from '@/components/ActionForm'
import { PageHead } from '@/components/Heads'
import { requireAdmin } from '@/lib/auth'
import { changeHamperArchived, changeHamperStock } from './actions'

export const metadata: Metadata = { title: 'Hampers' }

export default async function HampersPage({ searchParams }: PageProps<'/hampers'>) {
  await requireAdmin()
  const showArchived = (await searchParams).view === 'archived'
  const [hampers, products] = await Promise.all([listHampers(), listProducts()])
  const shown = hampers.filter((h) => h.archived === showArchived)
  const worthOf = (items: { productId: string; quantity: number }[]) =>
    items.reduce((sum, i) => sum + (products.find((p) => p._id === i.productId)?.price ?? 0) * i.quantity, 0)
  return (
    <>
      <PageHead
        title="Gift hampers and combos"
        info="Boxes made of products from your menu, sold together at one price. They show on the menu under Gift hampers."
      >
        <Link href="/hampers/new" className="btn btn-primary btn-sm">Add a hamper</Link>
      </PageHead>
      <nav className="tabs" aria-label="Hamper status">
        <Link href="/hampers" className="chip" aria-current={showArchived ? undefined : 'page'}>On the menu</Link>
        <Link href="/hampers?view=archived" className="chip" aria-current={showArchived ? 'page' : undefined}>Archived</Link>
      </nav>
      {shown.length === 0 ? (
        <div className="empty">
          <strong>{showArchived ? 'Nothing is archived.' : 'No hampers yet.'}</strong>
          {!showArchived && <Link href="/hampers/new" className="btn btn-primary btn-sm">Add your first hamper</Link>}
        </div>
      ) : (
        <ul className="rows">
          {shown.map((h) => (
            <li key={h._id} className="row">
              <span className="product-name">
                {h.photoId && (
                  // eslint-disable-next-line @next/next/no-img-element -- a stored photo, already resized
                  <img src={`/photos/${h.photoId}`} alt="" className="thumb" />
                )}
                <span>
                  <strong>{h.name}</strong>
                  <small>{h.items.reduce((n, i) => n + i.quantity, 0)} treats inside</small>
                </span>
              </span>
              <span>
                {formatMoney(h.price)}
                {worthOf(h.items) > h.price && <small>Worth {formatMoney(worthOf(h.items))} separately</small>}
              </span>
              <span>{!h.inStock && <span className="tag tag-alert">Sold out</span>}</span>
              <span className="row-actions">
                <Link href={`/hampers/${h._id}`} className="btn btn-sm" aria-label={`Edit ${h.name}`}>Edit</Link>
                {!h.archived && (
                  <ActionForm
                    key={`stock-${h.inStock}`}
                    submit={h.inStock ? 'Mark sold out' : 'Mark in stock'}
                    action={changeHamperStock.bind(null, h._id, h.name, !h.inStock)}
                  />
                )}
                <ActionForm
                  submit={h.archived ? 'Restore' : 'Archive'}
                  danger={!h.archived}
                  confirm={h.archived ? undefined : {
                    title: `Archive ${h.name}?`,
                    body: 'It leaves the menu straight away. You can restore it later from the Archived tab.',
                    confirm: 'Archive it',
                    danger: true,
                  }}
                  action={changeHamperArchived.bind(null, h._id, h.name, !h.archived)}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
