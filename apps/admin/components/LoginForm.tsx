'use client'

import { useAction, type Action } from './useAction'

export function LoginForm({ action }: { action: Action }) {
  const { state, busy, onSubmit } = useAction(action)
  return (
    <form method="post" onSubmit={(e) => void onSubmit(e)} className="stack" noValidate>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" className="input" type="email" autoComplete="username" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" className="input" type="password" autoComplete="current-password" required />
      </div>
      <div role="alert">{state.error && <p className="field-error">{state.error}</p>}</div>
      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>Sign in</button>
    </form>
  )
}
