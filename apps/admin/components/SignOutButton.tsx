'use client'

import { useFormStatus } from 'react-dom'

/** Signing out waits on the server, so the button says so and the page fades while it leaves. */
export function SignOutButton({ title }: { title: string }) {
  const { pending } = useFormStatus()
  return (
    <>
      <button type="submit" className="btn btn-sm btn-quiet" title={title} disabled={pending} aria-busy={pending}>
        {pending && <span className="spinner" aria-hidden="true" />}
        {pending ? 'Signing out…' : 'Sign out'}
      </button>
      <span className="sr-only" role="status">{pending ? 'Signing out…' : ''}</span>
      {pending && (
        <div className="leaving" aria-hidden="true">
          <span className="route-bar" />
          <p className="page-loading-note"><span className="whisk-dots"><i /><i /><i /></span>Signing you out…</p>
        </div>
      )}
    </>
  )
}
