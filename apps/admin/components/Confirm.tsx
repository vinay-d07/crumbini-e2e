'use client'

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

export interface ConfirmOptions {
  title: string
  /** What happens, in a sentence or two. */
  body?: string
  /** The button's label: say what will happen, such as "Cancel order". */
  confirm?: string
  /** Red button, for changes that cannot be undone. */
  danger?: boolean
}

type Ask = (options: ConfirmOptions | string) => Promise<boolean>

const ConfirmContext = createContext<Ask>(async (options) =>
  window.confirm(typeof options === 'string' ? options : options.title))

/** Asks before a change that is hard to undo, in the kitchen's own style rather than the browser's. */
export function useConfirm(): Ask {
  return useContext(ConfirmContext)
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const answer = useRef<((yes: boolean) => void) | null>(null)
  const [asked, setAsked] = useState<ConfirmOptions | null>(null)

  const ask = useCallback<Ask>((options) => {
    const opts = typeof options === 'string' ? { title: options } : options
    answer.current?.(false)
    setAsked(opts)
    // Shown after React has put the words in.
    window.requestAnimationFrame(() => dialog.current?.showModal())
    return new Promise<boolean>((resolve) => { answer.current = resolve })
  }, [])

  const close = (yes: boolean) => {
    answer.current?.(yes)
    answer.current = null
    dialog.current?.close()
  }

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <dialog
        ref={dialog}
        className="confirm"
        aria-labelledby="confirm-title"
        aria-describedby={asked?.body ? 'confirm-body' : undefined}
        onCancel={(e) => { e.preventDefault(); close(false) }}
        onClick={(e) => { if (e.target === e.currentTarget) close(false) }}
      >
        {asked && (
          <div className="confirm-inner">
            <span className={asked.danger ? 'confirm-badge is-danger' : 'confirm-badge'} aria-hidden="true">
              {asked.danger ? '!' : '?'}
            </span>
            <h2 id="confirm-title">{asked.title}</h2>
            {asked.body && <p id="confirm-body" className="muted">{asked.body}</p>}
            <div className="confirm-actions">
              <button type="button" className="btn btn-sm" onClick={() => close(false)} autoFocus>Go back</button>
              <button
                type="button"
                className={asked.danger ? 'btn btn-sm btn-danger' : 'btn btn-sm btn-primary'}
                onClick={() => close(true)}
              >
                {asked.confirm ?? 'Yes, continue'}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </ConfirmContext.Provider>
  )
}
