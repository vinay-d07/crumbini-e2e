import type { CSSProperties } from 'react'

/** Grey stand-ins shaped like the page that is on its way. They fade in after a short delay, so quick pages never flash. */
type Shape = 'list' | 'detail' | 'form'

const bar = (width: string, i = 0): CSSProperties => ({ width, '--i': i } as CSSProperties)

function ListShape({ rows, tabs }: { rows: number; tabs: boolean }) {
  return (
    <>
      {tabs && <div className="sk-tabs">
        {[96, 120, 84, 100].map((w, i) => <span key={i} className="sk sk-chip" style={bar(`${w}px`, i)} />)}
      </div>}
      <ul className="rows">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="sk-row" style={{ '--i': i + 2 } as CSSProperties}>
            <span className="sk sk-thumb" />
            <span className="sk-lines">
              <span className="sk sk-line" style={bar(`${55 - (i % 3) * 8}%`)} />
              <span className="sk sk-line sk-small" style={bar(`${35 + (i % 2) * 10}%`)} />
            </span>
            <span className="sk sk-pill" />
          </li>
        ))}
      </ul>
    </>
  )
}

function Card({ lines, i }: { lines: number; i: number }) {
  return (
    <div className="card sk-card" style={{ '--i': i } as CSSProperties}>
      <span className="sk sk-line sk-heading" style={bar('40%')} />
      {Array.from({ length: lines }, (_, j) => (
        <span key={j} className="sk sk-line" style={bar(`${90 - ((j * 17) % 40)}%`)} />
      ))}
    </div>
  )
}

function FormCard({ fields, i }: { fields: number; i: number }) {
  return (
    <div className="card sk-card" style={{ '--i': i } as CSSProperties}>
      <span className="sk sk-line sk-heading" style={bar('30%')} />
      <div className="form-grid">
        {Array.from({ length: fields }, (_, j) => (
          <span key={j} className="sk-field">
            <span className="sk sk-line sk-small" style={bar('45%')} />
            <span className="sk sk-input" />
          </span>
        ))}
      </div>
    </div>
  )
}

export function PageLoading({ shape = 'list', label = 'Loading…', rows = 6, tabs = false }: {
  shape?: Shape
  label?: string
  rows?: number
  /** Status tabs above the list, as on the orders page. */
  tabs?: boolean
}) {
  return (
    <div className="page-loading" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">
        <div className="page-head">
          <span className="sk sk-title" />
          <span className="sk sk-button" />
        </div>
        {shape === 'list' && <ListShape rows={rows} tabs={tabs} />}
        {shape === 'detail' && (
          <div className="sk-split">
            <div className="stack"><Card lines={4} i={1} /><Card lines={5} i={2} /></div>
            <div className="stack"><Card lines={3} i={3} /><Card lines={2} i={4} /></div>
          </div>
        )}
        {shape === 'form' && (
          <div className="stack"><FormCard fields={4} i={1} /><FormCard fields={2} i={2} /><FormCard fields={4} i={3} /></div>
        )}
        <p className="page-loading-note">
          <span className="whisk-dots"><i /><i /><i /></span>
          {label}
        </p>
      </div>
    </div>
  )
}
