import type { Metadata } from 'next'
import { describeCoupon } from '@crumbini/core'
import { listCoupons } from '@crumbini/db'
import { ActionForm } from '@/components/ActionForm'
import { CouponForm } from '@/components/CouponForm'
import { PageHead, SectionHead } from '@/components/Heads'
import { requireAdmin } from '@/lib/auth'
import { removeCoupon, saveCoupon } from './actions'

export const metadata: Metadata = { title: 'Coupons' }

export default async function CouponsPage() {
  await requireAdmin()
  const coupons = await listCoupons()

  return (
    <>
      <PageHead
        title="Coupons"
        info="Codes customers type at checkout for a discount: a fixed ₹ amount off, a percentage off, or free delivery. Each can have a minimum order, a last day and a usage limit."
      />
      <div className="stack">
        <section className="card stack" aria-labelledby="new-coupon">
          <SectionHead id="new-coupon" title="Add a coupon" info="Make up a code, choose what it gives, and press Add coupon. It works at checkout straight away while Active is ticked." />
          <CouponForm action={saveCoupon.bind(null, null)} submit="Add coupon" />
        </section>

        {coupons.length > 0 && (
          <SectionHead title={`Your coupons (${coupons.length})`} info="Open a coupon to change it. Switching off Active stops it working without deleting it." />
        )}
        {coupons.map((coupon) => {
          const usedUp = coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit
          const expired = coupon.expiresAt !== null && new Date(coupon.expiresAt).getTime() < Date.now()
          return (
            <section className="card stack" key={coupon.code} aria-label={coupon.code}>
              <details>
                <summary>
                  <strong>{coupon.code}</strong>
                  <span>· {describeCoupon(coupon)}</span>
                  <span className="muted">· used {coupon.usedCount}{coupon.usageLimit > 0 ? ` of ${coupon.usageLimit}` : ''}</span>
                  {!coupon.active ? <span className="tag tag-alert">Off</span>
                    : expired ? <span className="tag tag-alert">Expired</span>
                    : usedUp ? <span className="tag tag-alert">Used up</span>
                    : <span className="tag tag-good">Working</span>}
                </summary>
                <CouponForm action={saveCoupon.bind(null, coupon.code)} coupon={coupon} submit="Save coupon" />
              </details>
              <ActionForm
                submit={`Delete ${coupon.code}`}
                danger
                confirm={{
                  title: `Delete the coupon ${coupon.code}?`,
                  body: 'Customers can no longer use it. Past orders keep their discount. To pause it instead, untick Active.',
                  confirm: 'Delete coupon',
                  danger: true,
                }}
                action={removeCoupon.bind(null, coupon.code)}
              />
            </section>
          )
        })}
      </div>
    </>
  )
}
