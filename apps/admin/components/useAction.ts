'use client'

import { useRouter } from 'next/navigation'
import { startTransition, useActionState, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { FormState } from '@/lib/form-state'
import { useConfirm, type ConfirmOptions } from './Confirm'
import { useToast } from './Toaster'

export type Action = (previous: FormState, data: FormData) => Promise<FormState>

export interface ActionOptions {
  /** Asked before a change that is hard to undo. Name what is affected. */
  confirm?: ConfirmOptions | string
  /** Shown when the action worked but said nothing itself. */
  success?: string
  /** Called after the action worked, for example to empty a form. */
  onDone?: () => void
}

/**
 * Sends a form to an action without clearing what was typed (React's own form
 * actions reset the fields, even when the action reports a problem). Results show
 * as toasts, field problems next to their boxes, and the page data refreshes itself.
 */
export function useAction(action: Action, options: ActionOptions = {}) {
  const router = useRouter()
  const toast = useToast()
  const ask = useConfirm()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const latest = useRef({ action, options, toast, router })
  latest.current = { action, options, toast, router }

  // The result is reported as soon as the action answers, not from an effect: buttons such as
  // "Mark sold out" are replaced by the refreshed page, and their form is gone by then.
  const run = useCallback(async (previous: FormState, data: FormData): Promise<FormState> => {
    const now = latest.current
    const result = await now.action(previous, data)
    setErrors(result.fields ?? {})
    if (result.error) {
      now.toast(result.error, 'error')
    } else if (result.done !== undefined) {
      now.toast(result.done || now.options.success || 'Saved.')
      now.options.onDone?.()
      // The server already refreshed this page; this also catches anything cached in the browser.
      now.router.refresh()
    }
    return result
  }, [])

  const [state, dispatch, pending] = useActionState(run, {})
  // Buttons wait for JavaScript, so nothing is ever sent as a plain page request.
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])

  const onSubmit = useCallback(async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return
    const data = new FormData(event.currentTarget)
    if (latest.current.options.confirm && !(await ask(latest.current.options.confirm))) return
    setErrors({})
    startTransition(() => dispatch(data))
  }, [pending, ask, dispatch])

  const clear = useCallback((name: string) => setErrors(({ [name]: _gone, ...rest }) => rest), [])
  const fieldErrors = useMemo(() => ({ errors, clear }), [errors, clear])

  return { state, pending, busy: pending || !ready, onSubmit, fieldErrors }
}
