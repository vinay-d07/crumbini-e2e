import type { Metadata } from 'next'
import { LoginForm } from '@/components/LoginForm'
import { signIn } from './actions'

export const metadata: Metadata = { title: 'Sign in' }

export default function LoginPage() {
  return (
    <main className="login">
      <div className="card stack">
        <h1>Kitchen admin</h1>
        <LoginForm action={signIn} />
        <p className="field-hint">
          No account yet? The owner creates it on this computer with <code>npm run admin:create</code>.
        </p>
      </div>
    </main>
  )
}
