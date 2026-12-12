'use client'

import { useState } from 'react'
import type { Coupon, CouponKind } from '@crumbini/core'
import { ActionForm } from './ActionForm'
import { Field } from './Field'
import type { Action } from './useAction'

const rupees = (paise: number) => (paise === 0 ? '' : paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2))

const KINDS: { value: CouponKind; label: string; hint: string }[] = [
  { value: 'flat', label: '₹ off', hint: 'A fixed amount, such as ₹100 off' },
  { value: 'percent', label: '% off', hint: 'A share of the treats, such as 10% off' },
  { value: 'free_delivery', label: 'Free delivery', hint: 'The delivery fee is waived' },
]

/** The boxes for one coupon. Only those that matter for the chosen type are shown. */
export function CouponForm({ action, coupon, submit }: { action: Action; coupon?: Coupon; submit: string }) {
  const [kind, setKind] = useState<CouponKind>(coupon?.kind ?? 'flat')
  const prefix = coupon?.code ?? 'new'
  const id = (name: string) => `${prefix}-${name}`
  return (
    <ActionForm className="stack" primary submit={submit} action={action} resetOnDone={!coupon}>
      <div className="form-grid">
        <Field name="code" id={id('code')} label="Code" required hint={coupon ? 'A code cannot be changed once made.' : 'Letters and digits, such as DIWALI100.'}>
          <input
            id={id('code')} name="code" className="input" maxLength={24} defaultValue={coupon?.code}
            readOnly={!!coupon} style={{ textTransform: 'uppercase' }} autoComplete="off"
          />
        </Field>
        <fieldset className="wide stack" style={{ gap: 8, border: 0, padding: 0 }}>
          <legend className="field-label" style={{ fontWeight: 700, marginBottom: 6 }}>What it gives</legend>
          <input type="hidden" name="kind" value={kind} />
          <div className="seg">
            {KINDS.map((k) => (
              <label key={k.value} title={k.hint}>
                <input type="radio" name={id('kind-choice')} value={k.value} checked={kind === k.value} onChange={() => setKind(k.value)} />
                <span>{k.label}</span>
              </label>
            ))}
          </div>
          <span className="field-hint">{KINDS.find((k) => k.value === kind)?.hint}.</span>
        </fieldset>
        {kind === 'flat' && (
          <Field name="amount" id={id('amount')} label="Amount off (₹)" required hint="Taken off the treats. Never more than they cost.">
            <input id={id('amount')} name="amount" className="input" inputMode="decimal" defaultValue={rupees(coupon?.amount ?? 0)} />
          </Field>
        )}
        {kind === 'percent' && (
          <>
            <Field name="percent" id={id('percent')} label="Percent off" required>
              <input id={id('percent')} name="percent" className="input" inputMode="numeric" defaultValue={coupon?.percent || ''} />
            </Field>
            <Field name="maxDiscount" id={id('maxDiscount')} label="Most it can take off (₹)" hint="Empty means no limit.">
              <input id={id('maxDiscount')} name="maxDiscount" className="input" inputMode="decimal" defaultValue={rupees(coupon?.maxDiscount ?? 0)} />
            </Field>
          </>
        )}
        <Field name="minOrder" id={id('minOrder')} label="Minimum order (₹)" hint="Empty means any order.">
          <input id={id('minOrder')} name="minOrder" className="input" inputMode="decimal" defaultValue={rupees(coupon?.minOrder ?? 0)} />
        </Field>
        <Field name="expiresAt" id={id('expiresAt')} label="Last day to use" hint="Empty means it never expires.">
          <input id={id('expiresAt')} name="expiresAt" type="date" className="input" defaultValue={coupon?.expiresAt?.slice(0, 10) ?? ''} />
        </Field>
        <Field name="usageLimit" id={id('usageLimit')} label="Times it can be used in total" hint="Empty means unlimited.">
          <input id={id('usageLimit')} name="usageLimit" className="input" inputMode="numeric" defaultValue={coupon?.usageLimit || ''} />
        </Field>
        <div className="wide checks">
          <label className="check"><input type="checkbox" name="oncePerCustomer" defaultChecked={coupon?.oncePerCustomer ?? true} />Once per customer (by mobile number)</label>
          <label className="check"><input type="checkbox" name="active" defaultChecked={coupon?.active ?? true} />Active</label>
        </div>
      </div>
    </ActionForm>
  )
}
