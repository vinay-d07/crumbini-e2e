'use client'

import { useState } from 'react'
import {
  EGG_GROUP_ID, EGGLESS_CHOICE, WITH_EGG_CHOICE, clampQuantity, defaultSelections, formatMoney, priceSelection, type Product,
} from '@crumbini/core'
import { EggDot, Stepper } from '@crumbini/ui'
import { useBagStore, useUiStore } from '@/lib/stores'
import { useStore } from './StoreProvider'

type Buyable = Pick<Product, 'id' | 'name' | 'price' | 'options' | 'inStock'>

const delta = (paise: number) => `${paise > 0 ? '+' : '−'}${formatMoney(Math.abs(paise))}`

/** Rendered as a fragment so the buy bar can stick within the whole info column. */
export function BuyPanel({ product, eggless = false }: {
  product: Buyable
  /** Starts on the eggless choice, as when arriving from the eggless menu. */
  eggless?: boolean
}) {
  const [selections, setSelections] = useState(() => {
    const start = defaultSelections(product)
    if (eggless && product.options?.some((g) => g.id === EGG_GROUP_ID)) start[EGG_GROUP_ID] = EGGLESS_CHOICE
    return start
  })
  const [quantity, setQuantity] = useState(1)
  const { hydrated, settings } = useStore()
  const closed = settings.storeClosed.closed
  const add = useBagStore((s) => s.add)
  const showToast = useUiStore((s) => s.showToast)
  const { unitPrice } = priceSelection(product, selections)

  return (
    <>
      {product.options?.map((group) => (
        <fieldset className={group.id === EGG_GROUP_ID ? 'pdp-option pdp-egg' : 'pdp-option'} key={group.id}>
          <legend>{group.name}</legend>
          <div className="pdp-choices">
            {group.choices.map((choice) => (
              <label className="choice" key={choice.id}>
                <input
                  type="radio"
                  name={`${product.id}-${group.id}`}
                  value={choice.id}
                  checked={selections[group.id] === choice.id}
                  onChange={() => setSelections((s) => ({ ...s, [group.id]: choice.id }))}
                />
                <span>
                  {group.id === EGG_GROUP_ID && choice.id === EGGLESS_CHOICE && <EggDot type="eggless" />}
                  {group.id === EGG_GROUP_ID && choice.id === WITH_EGG_CHOICE && <EggDot type="egg" />}
                  {choice.label}
                  {choice.priceDelta !== 0 && <small>{delta(choice.priceDelta)}</small>}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}

      <div className="pdp-buy">
        <output className="pdp-price" aria-label="Total">{formatMoney(unitPrice * quantity)}</output>
        <Stepper value={quantity} label={product.name} onChange={(q) => setQuantity(clampQuantity(q))} />
        <button
          type="button"
          className="btn btn-primary pdp-add"
          disabled={!product.inStock || !hydrated || closed}
          onClick={() => {
            add(product.id, selections, { name: product.name, unitPrice }, quantity)
            showToast(product.name)
          }}
        >
          {closed ? 'Shop is closed' : product.inStock ? 'Add to bag' : 'Sold out today'}
        </button>
      </div>
    </>
  )
}
