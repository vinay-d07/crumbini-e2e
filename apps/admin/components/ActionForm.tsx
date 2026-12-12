'use client'

import { useRef, type ReactNode } from 'react'
import type { ConfirmOptions } from './Confirm'
import { FieldErrorsContext } from './Field'
import { useAction, type Action } from './useAction'

/** A form around one admin action. Problems show next to their boxes and as a toast. */
export function ActionForm({
  action, submit, primary = false, danger = false, confirm, success, resetOnDone = false, className, children,
}: {
  action: Action
  /** The button's label: say what will happen. */
  submit: string
  primary?: boolean
  danger?: boolean
  /** Asked before a change that is hard to undo. Name what is affected. */
  confirm?: ConfirmOptions | string
  /** The toast when the action worked but said nothing itself. */
  success?: string
  /** Empties the form after it worked, as for "Add" forms. */
  resetOnDone?: boolean
  className?: string
  children?: ReactNode
}) {
  const form = useRef<HTMLFormElement>(null)
  const { busy, pending, onSubmit, fieldErrors } = useAction(action, {
    confirm,
    success,
    onDone: resetOnDone ? () => form.current?.reset() : undefined,
  })
  const look = primary ? 'btn-primary' : danger ? 'btn-danger' : 'btn-quiet'
  return (
    <FieldErrorsContext.Provider value={fieldErrors}>
      <form ref={form} method="post" onSubmit={(e) => void onSubmit(e)} className={className} noValidate aria-busy={pending}>
        {children}
        <button type="submit" className={`btn btn-sm ${look}`} disabled={busy}>
          {pending && <span className="spinner" aria-hidden="true" />}
          {submit}
        </button>
      </form>
    </FieldErrorsContext.Provider>
  )
}
