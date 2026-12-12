'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'

export type ToastKind = 'success' | 'error' | 'info'

interface Toast { id: number; kind: ToastKind; text: string }

type Show = (text: string, kind?: ToastKind) => void

const ToastContext = createContext<Show>(() => {})

/** Short messages in the corner after each change, so nobody has to reload to see it worked. */
export function useToast(): Show {
  return useContext(ToastContext)
}

const LIFETIME: Record<ToastKind, number> = { success: 3500, info: 4500, error: 7000 }

export function Toaster({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const next = useRef(1)
  const timers = useRef(new Map<number, number>())

  const dismiss = useCallback((id: number) => {
    setToasts((all) => all.filter((t) => t.id !== id))
    window.clearTimeout(timers.current.get(id))
    timers.current.delete(id)
  }, [])

  const show = useCallback<Show>((text, kind = 'success') => {
    if (!text) return
    const id = next.current++
    // At most three on screen: the oldest goes first.
    setToasts((all) => [...all.slice(-2), { id, kind, text }])
    timers.current.set(id, window.setTimeout(() => dismiss(id), LIFETIME[kind]))
  }, [dismiss])

  useEffect(() => {
    const all = timers.current
    return () => all.forEach((timer) => window.clearTimeout(timer))
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toasts" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'}>
            <span className="toast-icon" aria-hidden="true">{toast.kind === 'success' ? '✓' : toast.kind === 'error' ? '!' : 'i'}</span>
            <span className="toast-text">{toast.text}</span>
            <button type="button" className="toast-close" aria-label="Dismiss" onClick={() => dismiss(toast.id)}>×</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
