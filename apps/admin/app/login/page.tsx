import type { Metadata } from 'next'
import logo from '@crumbini/ui/assets/brand/logo.svg'
import { LoginForm } from '@/components/LoginForm'
import { signIn } from './actions'

export const metadata: Metadata = { title: 'Sign in' }

export default function LoginPage() {
  return (
    <main className="login">
      <div className="login-brand">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
        <img src={logo.src} width={178} height={66} alt="Ms. Crumbini" />
        <span className="admin-badge">Kitchen</span>
      </div>
      <div className="card stack">
        <h1>Sign in to the kitchen</h1>
        <LoginForm action={signIn} />
        <p className="field-hint">
          No account yet? The owner creates it on this computer with <code>npm run admin:create</code>.
        </p>
      </div>
    </main>
  )
}
