import type { Metadata } from 'next'
import Link from 'next/link'
import { listProducts } from '@crumbini/db'
import { HamperForm } from '@/components/HamperForm'
import { requireAdmin } from '@/lib/auth'
import { saveHamper } from '../actions'

export const metadata: Metadata = { title: 'Add a hamper' }

export default async function NewHamperPage() {
  await requireAdmin()
  return (
    <>
      <p><Link href="/hampers" className="text-link">Back to hampers</Link></p>
      <div className="page-head"><h1>Add a hamper</h1></div>
      <HamperForm action={saveHamper.bind(null, null)} products={await listProducts()} submit="Add hamper" />
    </>
  )
}
