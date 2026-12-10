import 'server-only'
import { after } from 'next/server'
import { noteOrderEvent } from '@crumbini/db'
import { sendMail, type Message } from './mail'

type Email = { number: string; label: string; to: string; message: Message; by: string }

/** Sends one email and writes the outcome to the order's history. */
export async function sendAndRecord({ number, label, to, message, by }: Email) {
  const result = await sendMail(to, message)
  await noteOrderEvent(number, result.sent ? `${label} emailed to ${to}` : `${label} not emailed to ${to}: ${result.reason}`, by)
  return result
}

/**
 * Records that an email is due, then sends it after the response, so nobody waits on the mail service.
 * A "queued" entry with no outcome means the server stopped before the send finished.
 */
export async function queueEmail(email: Email) {
  await noteOrderEvent(email.number, `${email.label} email queued`, email.by)
  after(() => sendAndRecord(email).catch((error) => {
    console.error('Email not recorded:', error instanceof Error ? error.message : error)
  }))
}
