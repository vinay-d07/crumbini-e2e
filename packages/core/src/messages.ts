import { formatDeliveryDate } from './slots'
import type { PartyEnquiry } from './validation'

export function whatsappUrl(digits: string, text?: string): string {
  const number = digits.replace(/\D/g, '')
  // wa.me needs the country code; a bare ten-digit number is an Indian mobile.
  const base = `https://wa.me/${number.length === 10 ? `91${number}` : number}`
  return text ? `${base}?text=${encodeURIComponent(text)}` : base
}

export function mailtoUrl(email: string, subject: string, body: string): string {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

const kindLabel = (enquiry: PartyEnquiry) => (enquiry.kind === 'party' ? 'Party' : 'Corporate')

export function partyEnquirySubject(enquiry: PartyEnquiry): string {
  return `${kindLabel(enquiry)} order enquiry`
}

export function partyEnquiryMessage(enquiry: PartyEnquiry): string {
  const lines = [
    'Hi Ms. Crumbini! I would like to ask about an order.',
    '',
    `Type of order: ${kindLabel(enquiry)}`,
    `Name: ${enquiry.name}`,
    enquiry.kind === 'corporate' && enquiry.company ? `Company: ${enquiry.company}` : null,
    `Date needed: ${formatDeliveryDate(enquiry.date)} (${enquiry.date})`,
    `Number of people: ${enquiry.headCount}`,
    `City: ${enquiry.city}`,
    enquiry.details ? `Details: ${enquiry.details}` : null,
  ]
  return lines.filter((line) => line !== null).join('\n')
}
