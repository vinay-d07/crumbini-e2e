'use client'

import { useState } from 'react'
import type { z } from 'zod'
import { fieldErrors } from '@crumbini/core'

/**
 * Validates a field when it loses focus, and drops its message as soon as it is fixed.
 * `validate` is built on demand so date rules always use the current time.
 */
export function useFormErrors<T extends object>(validate: (values: T) => z.ZodError | undefined) {
  const [errors, setErrors] = useState<Record<string, string>>({})

  const messageFor = (values: T, field: string) => {
    const error = validate(values)
    return error ? fieldErrors(error)[field] : undefined
  }

  const set = (field: string, message: string | undefined) =>
    setErrors((current) => {
      if (current[field] === message) return current
      const next = { ...current }
      if (message) next[field] = message
      else delete next[field]
      return next
    })

  return {
    errors,
    onBlur: (values: T, field: keyof T & string) => set(field, messageFor(values, field)),
    onChange: (values: T, field: keyof T & string) => {
      if (errors[field] && !messageFor(values, field)) set(field, undefined)
    },
    /** The same for some fields only, as when moving on from one step of a form. */
    checkFields: (values: T, form: HTMLFormElement | null, fields: readonly string[]) => {
      const error = validate(values)
      const all = error ? fieldErrors(error) : {}
      const found = Object.fromEntries(Object.entries(all).filter(([field]) => fields.includes(field)))
      setErrors(found)
      const first = [...(form?.elements ?? [])].find(
        (el): el is HTMLInputElement => el instanceof HTMLElement && 'name' in el && String(el.name) in found,
      )
      first?.focus()
      return Object.keys(found).length === 0
    },
    /** Shows every problem and focuses the first. True when the form is valid. */
    checkAll: (values: T, form: HTMLFormElement | null) => {
      const error = validate(values)
      const found = error ? fieldErrors(error) : {}
      setErrors(found)
      if (!error) return true
      const first = [...(form?.elements ?? [])].find(
        (el): el is HTMLInputElement => el instanceof HTMLElement && 'name' in el && String(el.name) in found,
      )
      first?.focus()
      return false
    },
  }
}
