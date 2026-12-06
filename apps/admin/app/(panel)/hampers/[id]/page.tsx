import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getHamperDoc, listProducts } from '@crumbini/db'
import { HamperForm } from '@/components/HamperForm'
import { requireAdmin } from '@/lib/auth'
import { saveHamper } from '../actions'

export const metadata: Metadata = { title: 'Edit hamper' }

export default async function EditHamperPage({ params }: PageProps<'/hampers/[id]'>) {
  await requireAdmin()
  const [hamper, products] = await Promise.all([getHamperDoc((await params).id), listProducts()])
  if (!hamper) notFound()
  return (
    <>
      <p><Link href="/hampers" className="text-link">Back to hampers</Link></p>
      <div className="page-head"><h1>Edit {hamper.name}</h1></div>
      <HamperForm
        key={hamper.updatedAt.toISOString()} action={saveHamper.bind(null, hamper._id)}
        hamper={hamper} products={products} submit="Save changes"
      />
    </>
  )
}
