import type { ReactNode } from 'react'

/** Ids that tie a control to its error or hint. Spread `control` onto the input. */
export function fieldProps(id: string, error: string | undefined) {
  return {
    id,
    name: id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
  } as const
}

export function Field({ id, label, error, hint, required, className, children }: {
  id: string
  label: string
  error?: string
  hint?: ReactNode
  /** Shows the red star. The control still needs its own "required". */
  required?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <div className={['field', error && 'has-error', className].filter(Boolean).join(' ')}>
      <label htmlFor={id}>{label}{required && <span className="req" aria-hidden="true"> *</span>}</label>
      {children}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
    </div>
  )
}
