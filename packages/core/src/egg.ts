import type { EggType, Product, ProductOption } from './types'

/** The choice group added to products that can be made either way. Its id is reserved. */
export const EGG_GROUP_ID = 'egg'
export const WITH_EGG_CHOICE = 'with-egg'
export const EGGLESS_CHOICE = 'eggless'

export const EGG_LABELS: Record<EggType, string> = {
  egg: 'Contains egg',
  eggless: 'Eggless',
  both: 'Egg or eggless',
}

type Eggy = Pick<Product, 'eggType' | 'isEggless' | 'options'>

/** How a product is made, also for records saved before eggType existed. */
export function eggTypeOf(product: Eggy): EggType {
  if (product.eggType) return product.eggType
  if (product.isEggless) return 'eggless'
  return product.options?.some((g) => g.id === EGG_GROUP_ID) ? 'both' : 'egg'
}

/** The "Egg or eggless" choice group, with the extra the eggless version costs. */
export function eggOption(egglessExtra: number): ProductOption {
  return {
    id: EGG_GROUP_ID,
    name: 'Egg or eggless',
    choices: [
      { id: WITH_EGG_CHOICE, label: 'With egg', priceDelta: 0 },
      { id: EGGLESS_CHOICE, label: 'Eggless', priceDelta: egglessExtra },
    ],
  }
}

/** Paise added for the eggless version, or null when the customer has no such choice. */
export function egglessExtra(product: Eggy): number | null {
  const group = product.options?.find((g) => g.id === EGG_GROUP_ID)
  return group?.choices.find((c) => c.id === EGGLESS_CHOICE)?.priceDelta ?? null
}

/** Whether a product can be had eggless, either always or as a choice. */
export const canBeEggless = (product: Eggy) => eggTypeOf(product) !== 'egg'
/** Whether a product can be had with egg, either always or as a choice. */
export const canHaveEgg = (product: Eggy) => eggTypeOf(product) !== 'eggless'
