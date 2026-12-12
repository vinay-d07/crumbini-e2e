import type { Metadata } from 'next'
import { parseProductFilters } from '@crumbini/core'
import { PageHero } from '@crumbini/ui'
import { MenuBrowser } from '@/components/MenuBrowser'
import { getCategories, getProducts } from '@/lib/data'
import { pageMeta } from '@/lib/site'

export const metadata: Metadata = pageMeta({
  title: 'Menu',
  description: 'Cupcakes, cookies, cakes, pastries, brownies and donuts, baked to order in Bengaluru. Egg and eggless options.',
  path: '/menu',
})

export default async function MenuPage({ searchParams }: PageProps<'/menu'>) {
  const [categories, products] = await Promise.all([getCategories(), getProducts()])
  const filters = parseProductFilters(await searchParams, categories.map((c) => c.id))

  return (
    <>
      <PageHero
        eyebrow="The menu"
        title="Pick your craving"
        lead="For every mood, from “treat yourself” to “it's been a week”."
        art="treat"
      />
      <div className="container menu-wrap">
        <MenuBrowser
          categories={categories.map(({ id, name }) => ({ id, name }))}
          products={products}
          initial={filters}
        />
      </div>
    </>
  )
}
