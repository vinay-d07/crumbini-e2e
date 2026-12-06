import type { Metadata } from 'next'
import { describeCoupon, formatMoney, type Coupon } from '@crumbini/core'
import { listCoupons } from '@crumbini/db'
import { ActionForm } from '@/components/ActionForm'
import { requireAdmin } from '@/lib/auth'
import { removeCoupon, saveCoupon } from './actions'

export const metadata: Metadata = { title: 'Coupons' }

const rupees = (paise: number) => (paise === 0 ? '' : paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2))

function CouponFields({ coupon, prefix }: { coupon?: Coupon; prefix: string }) {
  const id = (name: string) => `${prefix}-${name}`
  return (
    <div className="form-grid">
      <div className="field">
        <label htmlFor={id('code')}>Code</label>
        <input
          id={id('code')} name="code" className="input" maxLength={24} defaultValue={coupon?.code}
          readOnly={!!coupon} style={{ textTransform: 'uppercase' }}
        />
      </div>
      <div className="field">
        <label htmlFor={id('kind')}>Type</label>
        <select id={id('kind')} name="kind" className="select" defaultValue={coupon?.kind ?? 'percent'}>
          <option value="percent">Percent off</option>
          <option value="free_delivery">Free delivery</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor={id('percent')}>Percent off</label>
        <input id={id('percent')} name="percent" className="input" inputMode="numeric" defaultValue={coupon?.percent || ''} />
      </div>
      <div className="field">
        <label htmlFor={id('maxDiscount')}>Most it can take off (₹)</label>
        <input id={id('maxDiscount')} name="maxDiscount" className="input" inputMode="decimal" defaultValue={rupees(coupon?.maxDiscount ?? 0)} />
        <span className="field-hint">Empty means no limit.</span>
      </div>
      <div className="field">
        <label htmlFor={id('minOrder')}>Minimum order (₹)</label>
        <input id={id('minOrder')} name="minOrder" className="input" inputMode="decimal" defaultValue={rupees(coupon?.minOrder ?? 0)} />
      </div>
      <div className="field">
        <label htmlFor={id('expiresAt')}>Last day to use</label>
        <input id={id('expiresAt')} name="expiresAt" type="date" className="input" defaultValue={coupon?.expiresAt?.slice(0, 10) ?? ''} />
        <span className="field-hint">Empty means it never expires.</span>
      </div>
      <div className="field">
        <label htmlFor={id('usageLimit')}>Times it can be used in total</label>
        <input id={id('usageLimit')} name="usageLimit" className="input" inputMode="numeric" defaultValue={coupon?.usageLimit || ''} />
        <span className="field-hint">Empty means unlimited.</span>
      </div>
      <div className="wide checks">
        <label className="check"><input type="checkbox" name="oncePerCustomer" defaultChecked={coupon?.oncePerCustomer ?? true} />Once per customer (by mobile number)</label>
        <label className="check"><input type="checkbox" name="active" defaultChecked={coupon?.active ?? true} />Active</label>
      </div>
    </div>
  )
}

export default async function CouponsPage() {
  await requireAdmin()
  const coupons = await listCoupons()

  return (
    <>
      <div className="page-head"><h1>Coupons</h1></div>
      <div className="stack">
        {coupons.map((coupon) => (
          <section className="card stack" key={coupon.code} aria-label={coupon.code}>
            <details>
              <summary>
                <strong>{coupon.code}</strong> · {describeCoupon(coupon)} · used {coupon.usedCount}
                {coupon.usageLimit > 0 ? ` of ${coupon.usageLimit}` : ''}
                {!coupon.active && <>&nbsp;<span className="tag tag-alert">Off</span></>}
                {coupon.minOrder > 0 && <>&nbsp;<span className="muted">min {formatMoney(coupon.minOrder)}</span></>}
              </summary>
              <ActionForm className="stack" primary submit="Save coupon" action={saveCoupon.bind(null, coupon.code)}>
                <CouponFields coupon={coupon} prefix={coupon.code} />
              </ActionForm>
            </details>
            <ActionForm
              submit={`Delete ${coupon.code}`}
              confirm={`Delete the coupon ${coupon.code}? Past orders keep their discount.`}
              action={removeCoupon.bind(null, coupon.code)}
            />
          </section>
        ))}
        <section className="card stack" aria-labelledby="new-coupon">
          <h2 id="new-coupon">Add a coupon</h2>
          <ActionForm key={coupons.length} className="stack" primary submit="Add coupon" action={saveCoupon.bind(null, null)}>
            <CouponFields prefix="new" />
          </ActionForm>
        </section>
      </div>
    </>
  )
}
