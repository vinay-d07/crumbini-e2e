import 'server-only'
import { InputError } from '@crumbini/db'
import type { FormState } from './form-state'

export const text = (data: FormData, name: string): string => {
  const value = data.get(name)
  return typeof value === 'string' ? value : ''
}

export const list = (data: FormData, name: string): string[] =>
  text(data, name).split(',').map((item) => item.trim()).filter(Boolean)

export const wholeNumber = (data: FormData, name: string): number => {
  const value = text(data, name).trim()
  return /^\d{1,6}$/.test(value) ? Number(value) : NaN
}

/** A number with an optional decimal part, such as 3 or 1.3. NaN if unreadable. */
export const decimal = (data: FormData, name: string): number => {
  const value = text(data, name).trim()
  return /^-?\d{1,7}(\.\d{1,6})?$/.test(value) ? Number(value) : NaN
}

/** "129" or "129.50" rupees to paise, without floating-point rounding. NaN if unreadable. */
export function paise(value: string): number {
  const match = /^(-)?(\d{1,7})(?:\.(\d{1,2}))?$/.exec(value.trim().replace(/[₹,\s]/g, ''))
  if (!match) return NaN
  const amount = Number(match[2]) * 100 + Number((match[3] ?? '').padEnd(2, '0'))
  return match[1] ? -amount : amount
}

/** Runs a change and turns problems the person can fix into form messages. */
export async function attempt(work: () => Promise<void>, done: string): Promise<FormState> {
  try {
    await work()
    return { done }
  } catch (error) {
    if (error instanceof InputError) return { error: error.message, fields: error.fields }
    console.error(error)
    return { error: 'That did not work. Check the database connection and try again.' }
  }
}
