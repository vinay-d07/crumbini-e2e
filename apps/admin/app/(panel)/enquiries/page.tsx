import type { Metadata } from 'next'
import { formatDeliveryDate } from '@crumbini/core'
import { listEnquiries, listSubscribers } from '@crumbini/db'
import { CopyButton } from '@/components/CopyButton'
import { PageHead, SectionHead } from '@/components/Heads'
import { requireAdmin } from '@/lib/auth'
import { kitchenStamp } from '@/lib/dates'

export const metadata: Metadata = { title: 'Enquiries' }

export default async function EnquiriesPage() {
  await requireAdmin()
  const [enquiries, subscribers] = await Promise.all([listEnquiries(), listSubscribers()])

  return (
    <>
      <PageHead
        title="Party and corporate enquiries"
        info="Requests from the Party orders page. The customer also sends the same message on WhatsApp or email, so reply to them there."
      />
      {enquiries.length === 0 ? (
        <div className="empty"><strong>No enquiries yet.</strong></div>
      ) : (
        <>
          <p className="muted">
            The form does not ask for contact details: the customer sends the same message on WhatsApp or email.
          </p>
          <ul className="rows">
            {enquiries.map((e) => (
              <li key={e.id} className="card">
                <strong>{e.name}{e.company && e.kind === 'corporate' ? `, ${e.company}` : ''}</strong>
                {' · '}{e.kind === 'party' ? 'Party' : 'Corporate'} for {e.headCount} people
                <br />
                Needed {formatDeliveryDate(e.date)} ({e.date}) in {e.city}
                {e.details && <><br />{e.details}</>}
                <br />
                <span className="muted">Received {kitchenStamp(e.createdAt)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="page-head" style={{ marginTop: 32 }}>
        <SectionHead title={`Newsletter sign-ups (${subscribers.length})`} info="Emails from the sign-up box in the shop’s footer. Copy them all to paste into your email tool." />
        {subscribers.length > 0 && (
          <CopyButton value={subscribers.map((s) => s._id).join(', ')} label="all email addresses" />
        )}
      </div>
      {subscribers.length === 0 ? (
        <div className="empty"><strong>Nobody has signed up yet.</strong></div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th scope="col">Email</th><th scope="col">Signed up</th></tr></thead>
            <tbody>
              {subscribers.map((s) => (
                <tr key={s._id}><td>{s._id}</td><td>{kitchenStamp(s.createdAt)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
