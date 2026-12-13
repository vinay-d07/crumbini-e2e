import Link from 'next/link'
import { Suspense, type ReactNode } from 'react'
import logo from '@crumbini/ui/assets/brand/logo.svg'
import { ConfirmProvider } from '@/components/Confirm'
import { FlashToast } from '@/components/FlashToast'
import { Nav } from '@/components/Nav'
import { SignOutButton } from '@/components/SignOutButton'
import { Toaster } from '@/components/Toaster'
import { countUnverified } from '@crumbini/db'
import { requireAdmin } from '@/lib/auth'
import { signOut } from './actions'

/** Pages check the sign-in themselves too: a layout is not re-run on every navigation. */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin()
  const waiting = await countUnverified().catch(() => 0)
  return (
    <Toaster>
      <ConfirmProvider>
        <header className="admin-header">
          <div className="bar">
            <Link href="/" className="admin-brand" aria-label="Kitchen admin home">
              {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG */}
              <img src={logo.src} width={120} height={44} alt="Ms. Crumbini" />
              <span className="admin-badge">Kitchen</span>
            </Link>
            <Nav waiting={waiting} />
            <form action={signOut} className="admin-signout">
              <span className="muted admin-who">{admin.email}</span>
              <SignOutButton title={`Signed in as ${admin.email}`} />
            </form>
          </div>
        </header>
        <main className="admin-main">{children}</main>
        <Suspense><FlashToast /></Suspense>
      </ConfirmProvider>
    </Toaster>
  )
}
