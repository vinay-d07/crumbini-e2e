import { amountToFreeDelivery, formatMoney, type PricingSettings, type Totals } from '@crumbini/core'
import { MinusIcon, PlusIcon } from './Icons'

export function Stepper({ value, min = 1, max = 50, label, onChange }: {
  value: number
  min?: number
  max?: number
  /** What is being counted, for screen readers. */
  label: string
  onChange: (value: number) => void
}) {
  return (
    <div className="stepper" role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`One less ${label}`}>
        <MinusIcon size={16} />
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`One more ${label}`}>
        <PlusIcon size={16} />
      </button>
    </div>
  )
}

export function OrderTotals({ totals, settings, deliveryText }: {
  totals: Totals
  settings: PricingSettings
  /** Replaces the delivery amount, for example "At checkout" before an address is known. */
  deliveryText?: string
}) {
  const missing = deliveryText ? 0 : amountToFreeDelivery(totals.subtotal, settings)
  return (
    <div className="totals">
      {missing > 0 && (
        <div className="free-delivery">
          <span>Add {formatMoney(missing)} more for free delivery</span>
          <div className="free-delivery-bar" aria-hidden="true">
            <span style={{ width: `${Math.min(100, (totals.subtotal / settings.freeDeliveryAbove) * 100)}%` }} />
          </div>
        </div>
      )}
      <dl>
        <div><dt>Subtotal</dt><dd>{formatMoney(totals.subtotal)}</dd></div>
        <div><dt>Delivery</dt><dd>{deliveryText ?? (totals.delivery === 0 ? 'Free' : formatMoney(totals.delivery))}</dd></div>
        {totals.discount > 0 && <div><dt>Coupon</dt><dd>−{formatMoney(totals.discount)}</dd></div>}
        <div><dt>Taxes ({settings.taxPercent}%)</dt><dd>{formatMoney(totals.tax)}</dd></div>
        {totals.rounding !== 0 && (
          <div><dt>Rounding</dt><dd>{formatMoney(totals.rounding)}</dd></div>
        )}
        <div className="totals-grand"><dt>Total</dt><dd>{formatMoney(totals.total)}</dd></div>
      </dl>
    </div>
  )
}
