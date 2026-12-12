'use client'

import { createContext, useContext, type ReactNode } from 'react'

interface FieldErrors {
  errors: Record<string, string>
  clear: (name: string) => void
}

export const FieldErrorsContext = createContext<FieldErrors>({ errors: {}, clear: () => {} })

/** A labelled box. Shows the server's message for it underneath, until the box is changed. */
export function Field({ name, id, label, hint, error, wide, required, className, children }: {
  /** The control's name, which the server's messages use. */
  name: string
  /** The control's id, when it is not the name (as when a page has several such forms). */
  id?: string
  label: ReactNode
  hint?: ReactNode
  /** A message from the form itself, used before any from the server. */
  error?: string
  wide?: boolean
  required?: boolean
  className?: string
  children: ReactNode
}) {
  const { errors, clear } = useContext(FieldErrorsContext)
  const message = error ?? errors[name]
  return (
    <div
      className={['field', message && 'has-error', wide && 'wide', className].filter(Boolean).join(' ')}
      onInput={() => { if (errors[name]) clear(name) }}
      onChange={() => { if (errors[name]) clear(name) }}
    >
      <label htmlFor={id ?? name}>{label}{required && <span className="req" aria-hidden="true"> *</span>}</label>
      {children}
      {hint && !message && <span className="field-hint">{hint}</span>}
      {message && <span className="field-error" role="alert">{message}</span>}
    </div>
  )
}

/** The server's message for something that is not a single box, such as a list. */
export function FieldMessage({ name }: { name: string }) {
  const { errors } = useContext(FieldErrorsContext)
  return errors[name] ? <p className="field-error" role="alert">{errors[name]}</p> : null
}
