import type { Metadata } from 'next'
import { ART_NAMES, TONES, listCategories, type CategoryDoc } from '@crumbini/db'
import { ActionForm } from '@/components/ActionForm'
import { Field } from '@/components/Field'
import { PageHead, SectionHead } from '@/components/Heads'
import { requireAdmin } from '@/lib/auth'
import { changeCategoryArchived, saveCategory } from './actions'

export const metadata: Metadata = { title: 'Categories' }

function CategoryFields({ category, prefix, order }: { category?: CategoryDoc; prefix: string; order: number }) {
  const id = (name: string) => `${prefix}-${name}`
  return (
    <div className="form-grid">
      <Field name="name" id={id('name')} label="Name" required>
        <input id={id('name')} name="name" className="input" maxLength={40} defaultValue={category?.name} />
      </Field>
      <Field name="blurb" id={id('blurb')} label="Short line about it" required hint="Shown under the name on the home page.">
        <input id={id('blurb')} name="blurb" className="input" maxLength={80} defaultValue={category?.blurb} />
      </Field>
      <Field name="art" id={id('art')} label="Mascot">
        <select id={id('art')} name="art" className="select" defaultValue={category?.art ?? 'wink'}>
          {ART_NAMES.map((art) => <option key={art}>{art}</option>)}
        </select>
      </Field>
      <Field name="tone" id={id('tone')} label="Background">
        <select id={id('tone')} name="tone" className="select" defaultValue={category?.tone ?? 'pink'}>
          {TONES.map((tone) => <option key={tone}>{tone}</option>)}
        </select>
      </Field>
      <Field name="sortOrder" id={id('sortOrder')} label="Order" hint="Lower numbers come first on the menu.">
        <input id={id('sortOrder')} name="sortOrder" className="input" inputMode="numeric" defaultValue={order} />
      </Field>
    </div>
  )
}

export default async function CategoriesPage() {
  await requireAdmin()
  const categories = await listCategories()
  const next = categories.reduce((most, c) => Math.max(most, c.sortOrder), 0) + 10

  return (
    <>
      <PageHead
        title="Categories"
        info="The groups on the menu, such as Cupcakes or Cakes. Customers filter the menu by them. Every product belongs to one."
      />
      <div className="stack">
        {categories.map((category) => (
          <section className="card stack" key={category._id} aria-label={category.name}>
            <details>
              <summary>
                {category.name}
                {category.archived && <span className="tag tag-alert">Archived</span>}
              </summary>
              <ActionForm
                className="stack" primary submit="Save category"
                action={saveCategory.bind(null, category._id)}
              >
                <CategoryFields category={category} prefix={category._id} order={category.sortOrder} />
              </ActionForm>
            </details>
            <ActionForm
              submit={category.archived ? `Restore ${category.name}` : `Archive ${category.name}`}
              danger={!category.archived}
              confirm={category.archived ? undefined : {
                title: `Archive ${category.name}?`,
                body: 'It and all its products leave the menu. You can restore it later.',
                confirm: 'Archive category',
                danger: true,
              }}
              action={changeCategoryArchived.bind(null, category._id, category.name, !category.archived)}
            />
          </section>
        ))}
        <section className="card stack" aria-labelledby="new-category">
          <SectionHead id="new-category" title="Add a category" info="It shows on the menu once at least one product is in it." />
          <ActionForm
            key={categories.length} className="stack" primary submit="Add category" resetOnDone
            action={saveCategory.bind(null, null)}
          >
            <CategoryFields prefix="new" order={next} />
          </ActionForm>
        </section>
      </div>
    </>
  )
}
