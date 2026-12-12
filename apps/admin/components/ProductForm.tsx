'use client'

import { useState } from 'react'
import { EGG_LABELS, type EggType } from '@crumbini/core'
import { EggDot } from '@crumbini/ui'
import { Field, FieldErrorsContext } from './Field'
import { Legend } from './Heads'
import { useAction, type Action } from './useAction'

export interface ChoiceDraft {
  key: string
  /** Empty for a new choice; kept for existing ones so saved bags still match. */
  id: string
  label: string
  /** Rupees, as typed. */
  delta: string
}

export interface OptionDraft {
  key: string
  id: string
  name: string
  choices: ChoiceDraft[]
}

export interface ProductDraft {
  name: string
  category: string
  price: string
  shortDescription: string
  description: string
  tags: string
  allergens: string
  weight: string
  weightGrams: string
  isBestseller: boolean
  isNew: boolean
  eggType: EggType
  /** Rupees added for the eggless version, as typed. Only used when eggType is "both". */
  egglessExtra: string
  inStock: boolean
  postable: boolean
  vehicle: 'bike' | 'car'
  leadTimeDays: string
  sortOrder: string
  art: string
  tone: string
  photo: string
  options: OptionDraft[]
}

const newKey = () => Math.random().toString(36).slice(2, 10)

export function ProductForm({ action, product, categories, arts, tones, submit }: {
  action: Action
  product: ProductDraft
  categories: { id: string; name: string }[]
  arts: readonly string[]
  tones: readonly string[]
  submit: string
}) {
  const { busy, pending, onSubmit, fieldErrors } = useAction(action)
  const [options, setOptions] = useState(product.options)
  const [eggType, setEggType] = useState<EggType>(product.eggType)
  const errors = fieldErrors.errors

  const changeGroup = (key: string, change: (group: OptionDraft) => OptionDraft) =>
    setOptions((all) => all.map((g) => (g.key === key ? change(g) : g)))

  const input = (name: keyof ProductDraft) => ({
    id: name, name, className: 'input', defaultValue: String(product[name]),
    'aria-invalid': errors[name] ? true : undefined,
  })

  const check = (name: 'isBestseller' | 'isNew' | 'inStock' | 'postable', label: string) => (
    <label className="check">
      <input type="checkbox" name={name} defaultChecked={product[name]} />
      {label}
    </label>
  )

  return (
    <FieldErrorsContext.Provider value={fieldErrors}>
    <form method="post" onSubmit={(e) => void onSubmit(e)} className="stack" noValidate aria-busy={pending}>
      <fieldset className="card form-grid">
        <Legend title="The product" info="The name, price and words customers see on the menu and the product page. The price is for the first choice of every group below." />
        <Field name="name" label="Name" wide>
          <input {...input('name')} maxLength={80} />
        </Field>
        <Field name="category" label="Category" hint="The menu section it shows under. Pick another to move it.">
          <select id="category" name="category" className="select" defaultValue={product.category}>
            <option value="">Choose a category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field name="price" label="Price (₹)">
          <input {...input('price')} inputMode="decimal" />
        </Field>
        <Field name="shortDescription" label="Short description" wide>
          <input {...input('shortDescription')} maxLength={160} />
        </Field>
        <Field name="description" label="Description" wide>
          <textarea id="description" name="description" className="textarea" maxLength={2000} defaultValue={product.description} />
        </Field>
        <Field name="weight" label="Weight or pack size">
          <input {...input('weight')} maxLength={40} />
        </Field>
        <Field name="weightGrams" label="Weight for posting (grams)" hint="Used for the India Post fee.">
          <input {...input('weightGrams')} inputMode="numeric" />
        </Field>
        <Field name="allergens" label="Allergens" hint="Separate with commas.">
          <input {...input('allergens')} />
        </Field>
        <Field name="tags" label="Search words (optional)" hint="Separate with commas." wide>
          <input {...input('tags')} />
        </Field>
      </fieldset>

      <fieldset className="card stack">
        <Legend
          title="Egg or eggless"
          info="Tell customers how this is made. Pick “Both” if you can bake it either way: the product page then lets the customer choose, and you can charge extra for eggless."
        />
        <input type="hidden" name="eggType" value={eggType} />
        <div className="seg" role="radiogroup" aria-label="Egg or eggless">
          {(['egg', 'eggless', 'both'] as const).map((type) => (
            <label key={type}>
              <input type="radio" name="eggTypeChoice" value={type} checked={eggType === type} onChange={() => setEggType(type)} />
              <span>
                {type === 'both' ? <><EggDot type="egg" /><EggDot type="eggless" /></> : <EggDot type={type} />}
                {type === 'both' ? 'Both: customer chooses' : type === 'egg' ? 'With egg only' : 'Eggless only'}
              </span>
            </label>
          ))}
        </div>
        {eggType === 'both' && (
          <div className="form-grid">
            <Field
              name="egglessExtra" label="Extra for eggless (₹)"
              hint={`Added to the price when the customer picks Eggless. 0 means the same price. Shown as “${EGG_LABELS.both}”.`}
            >
              <input id="egglessExtra" name="egglessExtra" className="input" inputMode="decimal" defaultValue={product.egglessExtra} />
            </Field>
          </div>
        )}
      </fieldset>

      <fieldset className="card stack">
        <Legend
          title="Other choices, such as size or box"
          info="Each group is one question for the customer, such as Size: Half kg or One kg. The first choice is picked by default; the extra price is added to the product price."
        />
        {errors.options && <p className="field-error">{errors.options}</p>}
        <input
          type="hidden" name="options"
          value={JSON.stringify(options.map((g) => ({
            id: g.id, name: g.name,
            choices: g.choices.map((c) => ({ id: c.id, label: c.label, delta: c.delta })),
          })))}
        />
        {options.map((group, g) => (
          <div className="option-group" key={group.key}>
            <div className="field">
              <label htmlFor={`group-${group.key}`}>Group {g + 1} name</label>
              <input
                id={`group-${group.key}`} className="input" value={group.name} maxLength={40}
                onChange={(e) => changeGroup(group.key, (x) => ({ ...x, name: e.target.value }))}
              />
            </div>
            {group.choices.map((choice, c) => (
              <div className="option-choice" key={choice.key}>
                <div className="field">
                  <label htmlFor={`label-${choice.key}`}>Choice {c + 1}</label>
                  <input
                    id={`label-${choice.key}`} className="input" value={choice.label} maxLength={40}
                    onChange={(e) => changeGroup(group.key, (x) => ({
                      ...x, choices: x.choices.map((y) => (y.key === choice.key ? { ...y, label: e.target.value } : y)),
                    }))}
                  />
                </div>
                <div className="field">
                  <label htmlFor={`delta-${choice.key}`}>Extra price (₹)</label>
                  <input
                    id={`delta-${choice.key}`} className="input" inputMode="decimal" value={choice.delta}
                    onChange={(e) => changeGroup(group.key, (x) => ({
                      ...x, choices: x.choices.map((y) => (y.key === choice.key ? { ...y, delta: e.target.value } : y)),
                    }))}
                  />
                </div>
                <button
                  type="button" className="copy-btn"
                  aria-label={`Remove choice ${choice.label || c + 1}`}
                  onClick={() => changeGroup(group.key, (x) => ({
                    ...x, choices: x.choices.filter((y) => y.key !== choice.key),
                  }))}
                >
                  Remove
                </button>
              </div>
            ))}
            <div className="actions">
              <button
                type="button" className="btn btn-sm"
                onClick={() => changeGroup(group.key, (x) => ({
                  ...x, choices: [...x.choices, { key: newKey(), id: '', label: '', delta: '0' }],
                }))}
              >
                Add a choice
              </button>
              <button
                type="button" className="btn btn-sm"
                onClick={() => setOptions((all) => all.filter((x) => x.key !== group.key))}
              >
                Remove group {group.name}
              </button>
            </div>
          </div>
        ))}
        <button
          type="button" className="btn btn-sm self-start"
          onClick={() => setOptions((all) => [
            ...all, { key: newKey(), id: '', name: '', choices: [{ key: newKey(), id: '', label: '', delta: '0' }] },
          ])}
        >
          Add a choice group
        </button>
        <p className="field-hint">The first choice in each group is selected by default.</p>
      </fieldset>

      <fieldset className="card form-grid">
        <Legend
          title="Delivery and availability"
          info="Sold out products stay on the menu but cannot be ordered. Postable products can go anywhere in India by India Post; the rest are Bengaluru only. Lead time pushes the earliest delivery date later."
        />
        <div className="wide checks">
          {check('inStock', 'In stock')}
          {check('postable', 'Can be posted by India Post (outside Bengaluru)')}
          {check('isBestseller', 'Fan fave')}
          {check('isNew', 'New')}
        </div>
        <Field name="vehicle" label="Vehicle needed">
          <select id="vehicle" name="vehicle" className="select" defaultValue={product.vehicle}>
            <option value="bike">Bike safe</option>
            <option value="car">Car needed</option>
          </select>
        </Field>
        <Field name="leadTimeDays" label="Lead time (days)" hint="0 uses the usual dates.">
          <input {...input('leadTimeDays')} inputMode="numeric" />
        </Field>
        <Field name="sortOrder" label="Menu order" hint="Lower numbers come first.">
          <input {...input('sortOrder')} inputMode="numeric" />
        </Field>
      </fieldset>

      <fieldset className="card form-grid">
        <Legend title="Picture" info="A square photo looks best. Without a photo, the menu shows the mascot on the background colour you pick." />
        <Field name="photo" label="Photo (JPEG, PNG or WebP, up to 5 MB)" wide>
          <input id="photo" name="photo" type="file" className="input" accept="image/jpeg,image/png,image/webp" />
        </Field>
        {product.photo && (
          <div className="wide photo-current">
            {/* eslint-disable-next-line @next/next/no-img-element -- a stored photo, already resized */}
            <img src={product.photo} alt="Current photo" width={160} />
            <label className="check"><input type="checkbox" name="removePhoto" />Remove this photo</label>
          </div>
        )}
        <Field name="art" label="Mascot shown without a photo">
          <select id="art" name="art" className="select" defaultValue={product.art}>
            {arts.map((art) => <option key={art}>{art}</option>)}
          </select>
        </Field>
        <Field name="tone" label="Background">
          <select id="tone" name="tone" className="select" defaultValue={product.tone}>
            {tones.map((tone) => <option key={tone}>{tone}</option>)}
          </select>
        </Field>
      </fieldset>

      <button type="submit" className="btn btn-primary self-start" disabled={busy}>
        {pending && <span className="spinner" aria-hidden="true" />}
        {submit}
      </button>
    </form>
    </FieldErrorsContext.Provider>
  )
}
