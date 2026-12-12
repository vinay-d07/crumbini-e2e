import type { Metadata } from 'next'
import { getStoreSettings } from '@crumbini/db'
import { ActionForm } from '@/components/ActionForm'
import { Field } from '@/components/Field'
import { PageHead, SectionHead } from '@/components/Heads'
import { requireAdmin } from '@/lib/auth'
import { saveClosed, saveDelivery, saveIndiaPost } from './actions'

export const metadata: Metadata = { title: 'Settings' }

const rupees = (paise: number) => (paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2))

function Num({ name, label, value, hint, field }: {
  name: string
  label: string
  value: string | number
  hint?: string
  /** The name the server's messages use, when it differs from the box's name. */
  field?: string
}) {
  return (
    <Field name={field ?? name} id={name} label={label} hint={hint}>
      <input id={name} name={name} className="input" inputMode="decimal" defaultValue={String(value)} />
    </Field>
  )
}

const ZONE_LABELS = {
  near: 'Up to 200 km',
  mid: '201 to 1,000 km',
  far: '1,001 to 2,000 km',
  remote: 'Beyond 2,000 km',
} as const

export default async function SettingsPage() {
  await requireAdmin()
  const s = await getStoreSettings()
  const { localDelivery: d, indiaPost: post, shop } = s

  return (
    <>
      <PageHead title="Settings" info="How the shop works: whether it is open, what delivery costs, and where the kitchen is. Changes apply to the shop straight away." />
      <div className="stack">
        <section className="card stack" aria-labelledby="closed-title">
          <SectionHead id="closed-title" title="Shop open or closed" info="Close the shop for holidays or when you are fully booked. Customers can still browse, but cannot order. Your message shows on every page." />
          <p className="lead-text">
            Right now the shop is{' '}
            {s.storeClosed.closed ? <span className="tag tag-alert">Closed</span> : <span className="tag tag-good">Open</span>}
          </p>
          <ActionForm className="stack" primary submit="Save" action={saveClosed}>
            <label className="check">
              <input type="checkbox" name="closed" defaultChecked={s.storeClosed.closed} />
              Shop is closed
            </label>
            <Field name="message" label="Message for customers" hint="For example: “Bringing you new cakes. We will be back soon!”">
              <input id="message" name="message" className="input" maxLength={200} defaultValue={s.storeClosed.message} />
            </Field>
          </ActionForm>
        </section>

        <section className="card stack" aria-labelledby="delivery-title">
          <SectionHead id="delivery-title" title="Bengaluru delivery (Porter)" info="The fee customers pay for Porter delivery. It is worked out from the distance between the shop pin below and the pin the customer drops on the map." />
          <p className="lead-text">
            Fee = base fee for the first few km, then a rate for every extra km. Distance is a straight line from the
            shop to the address, multiplied by the road factor to approximate the road.
          </p>
          <ActionForm className="stack" primary submit="Save delivery settings" action={saveDelivery}>
            <div className="form-grid">
              <Num name="baseFee" label="Base fee (₹)" value={rupees(d.baseFee)} />
              <Num name="baseKm" label="Base distance (km)" value={d.baseKm} hint="Covered by the base fee." />
              <Num name="perKm" label="Rate per extra km (₹)" value={rupees(d.perKm)} />
              <Num name="maxKm" label="Farthest distance (km)" value={d.maxKm} hint="Beyond this we do not deliver by Porter." />
              <Num name="roadFactor" label="Road factor" value={d.roadFactor} hint="1.3 means roads are about 30% longer than a straight line." />
              <Num name="freeDeliveryAbove" label="Free Porter delivery above (₹)" value={rupees(s.freeDeliveryAbove)} />
              <Num name="outstationFreeAbove" label="Free India Post above (₹)" value={rupees(s.outstation.freeDeliveryAbove)} />
              <Num name="shopLat" label="Shop latitude" value={shop.lat} hint="From Google Maps: right-click the shop, copy the first number." />
              <Num name="shopLng" label="Shop longitude" value={shop.lng} hint="The second number." />
              <p className="wide field-hint">
                <a className="text-link" href={`https://www.google.com/maps?q=${shop.lat},${shop.lng}`} target="_blank" rel="noreferrer noopener">
                  Check the shop pin on Google Maps
                </a>
              </p>
            </div>
          </ActionForm>
        </section>

        <section className="card stack" aria-labelledby="post-title">
          <SectionHead id="post-title" title="India Post rates" info="The postage customers pay for India Post. It depends on how far the parcel goes and how heavy it is (set each product’s posting weight on the product)." />
          <p className="lead-text">
            The price depends on how far the parcel travels (straight-line km from the shop to the pincode) and its
            weight. Each parcel takes the first weight band it fits. Beyond the last band, the extra rate is added for
            every 500 g. These start as estimates: check them against the post office.
          </p>
          <ActionForm className="stack" primary submit="Save India Post rates" action={saveIndiaPost}>
            {(['near', 'mid', 'far', 'remote'] as const).map((zone) => (
              <fieldset className="form-grid" key={zone}>
                <legend>{ZONE_LABELS[zone]}</legend>
                {post.slabs[zone].map((band, i) => (
                  <div className="option-choice" key={i}>
                    <Num name={`${zone}-${i}-grams`} label={`Up to (grams) #${i + 1}`} value={band.upToGrams} />
                    <Num name={`${zone}-${i}-fee`} label="Fee (₹)" value={rupees(band.fee)} />
                  </div>
                ))}
                <Num name={`${zone}-extra`} label="Extra per 500 g (₹)" value={rupees(post.extraPer500g[zone])} />
              </fieldset>
            ))}
            <Num name="packingFee" label="Packing fee on every parcel (₹)" value={rupees(post.packingFee)} />
          </ActionForm>
        </section>
      </div>
    </>
  )
}
