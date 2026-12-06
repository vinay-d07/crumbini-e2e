import type { Metadata } from 'next'
import Link from 'next/link'
import { formatMoney } from '@crumbini/core'
import { listHampers } from '@crumbini/db'
import { ActionForm } from '@/components/ActionForm'
import { requireAdmin } from '@/lib/auth'
import { changeHamperArchived, changeHamperStock } from './actions'

export const metadata: Metadata = { title: 'Hampers' }

export default async function HampersPage({ searchParams }: PageProps<'/hampers'>) {
  await requireAdmin()
  const showArchived = (await searchParams).view === 'archived'
  const shown = (await listHampers()).filter((h) => h.archived === showArchived)
  return (
    <>
      <div className="page-head">
        <h1>Gift hampers and combos</h1>
        <Link href="/hampers/new" className="btn btn-primary btn-sm">Add a hamper</Link>
      </div>
      <nav className="tabs" aria-label="Hamper status">
        <Link href="/hampers" className="chip" aria-current={showArchived ? undefined : 'page'}>On the menu</Link>
        <Link href="/hampers?view=archived" className="chip" aria-current={showArchived ? 'page' : undefined}>Archived</Link>
      </nav>
      {shown.length === 0 ? (
        <p className="card">{showArchived ? 'Nothing is archived.' : 'No hampers yet. Add your first one.'}</p>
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
              <span>{formatMoney(h.price)}</span>
              <span>{!h.inStock && <span className="tag tag-alert">Sold out</span>}</span>
              <span className="row-actions">
                <Link href={`/hampers/${h._id}`} className="btn btn-sm" aria-label={`Edit ${h.name}`}>Edit</Link>
                {!h.archived && (
                  <ActionForm
                    key={`stock-${h.inStock}`}
                    submit={h.inStock ? 'Mark sold out' : 'Mark in stock'}
                    action={changeHamperStock.bind(null, h._id, !h.inStock)}
                  />
                )}
                <ActionForm
                  submit={h.archived ? 'Restore' : 'Archive'}
                  confirm={h.archived ? undefined : `Archive ${h.name}? It leaves the menu. You can restore it later.`}
                  action={changeHamperArchived.bind(null, h._id, !h.archived)}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
