'use client'

import { useState } from 'react'
import { COURIER_LABELS, couriersFor, courierWarnings, type Courier, type Order } from '@crumbini/core'
import { useAction, type Action } from './useAction'

const ALL: Courier[] = ['porter', 'india_post']
const WHERE: Record<Courier, string> = { porter: 'Inside Bengaluru', india_post: 'Anywhere in India' }

export function CourierForm({ action, order }: {
  action: Action
  order: Pick<Order, 'area' | 'slot' | 'lines' | 'delivery'>
}) {
  const allowed = couriersFor(order.area)
  const [chosen, setChosen] = useState<Courier | null>(order.delivery.courier)
  const [acknowledged, setAcknowledged] = useState(false)
  const { state, busy, onSubmit } = useAction(action)
  const warnings = chosen ? courierWarnings(order, chosen) : []
  const changed = chosen !== order.delivery.courier

  return (
    <form method="post" onSubmit={(e) => void onSubmit(e)} className="stack" noValidate>
      <fieldset className="choices">
        <legend className="sr-only">Delivery option</legend>
        {ALL.map((courier) => {
          const available = allowed.includes(courier)
          return (
            <label key={courier} className={available ? 'choice-row' : 'choice-row is-off'}>
              <input
                type="radio" name="courier" value={courier} disabled={!available}
                checked={chosen === courier}
                onChange={() => { setChosen(courier); setAcknowledged(false) }}
              />
              <span>
                <strong>{COURIER_LABELS[courier]}</strong>
                <small>{available ? WHERE[courier] : 'Not available: the address is outside Bengaluru'}</small>
              </span>
            </label>
          )
        })}
      </fieldset>

      {warnings.length > 0 && (
        <div className="warning">
          <ul>{warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
          {changed && (
            <label className="check">
              <input
                type="checkbox" name="acknowledged" checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
              />
              I have read this and want to continue
            </label>
          )}
        </div>
      )}
      {state.error && <p className="field-error">{state.error}</p>}
      <button type="submit" className="btn btn-sm btn-primary" disabled={busy || !chosen || !changed}>
        Save delivery option
      </button>
    </form>
  )
}
