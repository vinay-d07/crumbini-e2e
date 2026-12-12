'use client'

import { EGG_GROUP_ID, EGGLESS_CHOICE, defaultSelections, priceSelection } from '@crumbini/core'
import { PlusIcon } from '@crumbini/ui'
import { useBagStore, useUiStore } from '@/lib/stores'
import { useStore } from './StoreProvider'

export function AddButton({ productId, name, disabled, eggless = false }: {
  productId: string
  name: string
  disabled: boolean
  /** Adds the eggless version of a product made either way. */
  eggless?: boolean
}) {
  const { catalog, hydrated, settings } = useStore()
  const add = useBagStore((s) => s.add)
  const showToast = useUiStore((s) => s.showToast)

  return (
    <button
      type="button"
      className="btn btn-sm"
      // Adding before the saved bag has loaded would be overwritten by it.
      disabled={disabled || !hydrated || settings.storeClosed.closed}
      aria-label={`Add ${name}${eggless ? ', eggless,' : ''} to your bag`}
      onClick={() => {
        const product = catalog.find((p) => p.id === productId)
        if (!product) return
        const selections = defaultSelections(product)
        if (eggless && product.options?.some((g) => g.id === EGG_GROUP_ID)) selections[EGG_GROUP_ID] = EGGLESS_CHOICE
        add(product.id, selections, {
          name: product.name, unitPrice: priceSelection(product, selections).unitPrice,
        })
        showToast(product.name)
      }}
    >
      <PlusIcon size={16} />
      Add
    </button>
  )
}
