'use server'

import { revalidatePath } from 'next/cache'
import { createCategory, setCategoryArchived, updateCategory, type CategoryInput } from '@crumbini/db'
import { requireAdmin } from '@/lib/auth'
import { attempt, text, wholeNumber } from '@/lib/form'
import type { FormState } from '@/lib/form-state'

const readForm = (data: FormData): CategoryInput => ({
  name: text(data, 'name'),
  blurb: text(data, 'blurb'),
  art: text(data, 'art') as CategoryInput['art'],
  tone: text(data, 'tone') as CategoryInput['tone'],
  sortOrder: wholeNumber(data, 'sortOrder'),
})

async function run(work: () => Promise<unknown>, done: string): Promise<FormState> {
  await requireAdmin()
  const state = await attempt(async () => void (await work()), done)
  revalidatePath('/', 'layout')
  return state
}

/** Creates a category when "id" is null, otherwise updates it. */
export async function saveCategory(id: string | null, _previous: FormState, data: FormData): Promise<FormState> {
  return run(
    () => (id ? updateCategory(id, readForm(data)) : createCategory(readForm(data))),
    id ? `${text(data, 'name').trim()} saved.` : `${text(data, 'name').trim()} added.`,
  )
}

export async function changeCategoryArchived(id: string, name: string, archived: boolean): Promise<FormState> {
  return run(() => setCategoryArchived(id, archived), archived ? `${name} archived.` : `${name} is back on the menu.`)
}
