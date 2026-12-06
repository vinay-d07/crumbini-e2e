import { ART_NAMES, TONES, type HamperDoc, type ProductDoc } from '@crumbini/db'
import { ActionForm } from './ActionForm'
import type { Action } from './useAction'

const rupees = (paise: number) => (paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2))

export function HamperForm({ action, hamper, products, submit }: {
  action: Action
  hamper?: HamperDoc
  products: ProductDoc[]
  submit: string
}) {
  const quantity = (id: string) => hamper?.items.find((i) => i.productId === id)?.quantity ?? ''
  return (
    <ActionForm className="stack" primary submit={submit} action={action}>
      <fieldset className="card form-grid">
        <legend>The hamper</legend>
        <div className="field wide">
          <label htmlFor="name">Name</label>
          <input id="name" name="name" className="input" maxLength={80} defaultValue={hamper?.name} />
        </div>
        <div className="field wide">
          <label htmlFor="shortDescription">Short description</label>
          <input id="shortDescription" name="shortDescription" className="input" maxLength={160} defaultValue={hamper?.shortDescription} />
        </div>
        <div className="field wide">
          <label htmlFor="description">Description</label>
          <textarea id="description" name="description" className="textarea" maxLength={2000} defaultValue={hamper?.description} />
        </div>
      </fieldset>

      <fieldset className="card stack">
        <legend>What is inside</legend>
        <p className="muted">Type how many of each product go in the box. Leave empty to skip a product.</p>
        <ul className="rows">
          {products.filter((p) => !p.archived).map((p) => (
            <li key={p._id} className="row">
              <span><label htmlFor={`qty-${p._id}`}>{p.name}</label></span>
              <span>₹{rupees(p.price)}</span>
              <span>
                <input
                  id={`qty-${p._id}`} name={`qty-${p._id}`} className="input" inputMode="numeric"
                  style={{ width: 80 }} defaultValue={quantity(p._id)} aria-label={`How many ${p.name}`}
                />
              </span>
            </li>
          ))}
        </ul>
      </fieldset>

      <fieldset className="card form-grid">
        <legend>Price and availability</legend>
        <div className="field">
          <label htmlFor="price">Price (₹)</label>
          <input id="price" name="price" className="input" inputMode="decimal" defaultValue={hamper ? rupees(hamper.price) : ''} />
          <span className="field-hint">Leave empty to use the total of the products minus the discount.</span>
        </div>
        <div className="field">
          <label htmlFor="discountPercent">Discount on the products (%)</label>
          <input id="discountPercent" name="discountPercent" className="input" inputMode="numeric" defaultValue="" />
          <span className="field-hint">Only used when the price is empty.</span>
        </div>
        <div className="field">
          <label htmlFor="sortOrder">Order</label>
          <input id="sortOrder" name="sortOrder" className="input" inputMode="numeric" defaultValue={hamper?.sortOrder ?? 10} />
        </div>
        <div className="wide checks">
          <label className="check"><input type="checkbox" name="inStock" defaultChecked={hamper?.inStock ?? true} />In stock</label>
        </div>
      </fieldset>

      <fieldset className="card form-grid">
        <legend>Picture</legend>
        <div className="field wide">
          <label htmlFor="photo">Photo (JPEG, PNG or WebP, up to 5 MB)</label>
          <input id="photo" name="photo" type="file" className="input" accept="image/jpeg,image/png,image/webp" />
        </div>
        {hamper?.photoId && (
          <div className="wide photo-current">
            {/* eslint-disable-next-line @next/next/no-img-element -- a stored photo, already resized */}
            <img src={`/photos/${hamper.photoId}`} alt="Current photo" width={160} />
            <label className="check"><input type="checkbox" name="removePhoto" />Remove this photo</label>
          </div>
        )}
        <div className="field">
          <label htmlFor="art">Mascot shown without a photo</label>
          <select id="art" name="art" className="select" defaultValue={hamper?.art ?? 'treat'}>
            {ART_NAMES.map((a) => <option key={a}>{a}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="tone">Background</label>
          <select id="tone" name="tone" className="select" defaultValue={hamper?.tone ?? 'rose'}>
            {TONES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
      </fieldset>
    </ActionForm>
  )
}
