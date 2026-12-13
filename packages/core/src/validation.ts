import { z } from 'zod'
import { availableDates, kitchenDate } from './slots'
import type { DeliveryArea, PaymentMethod, StoreSettings } from './types'

/** Accepts "98765 43210" or "+91 98765-43210" and returns ten digits. */
export function normalisePhone(value: string): string {
  const compact = value.replace(/[\s()-]/g, '')
  return compact.replace(/^(\+91|91(?=\d{10}$)|0(?=\d{10}$))/, '')
}

const EMAIL_PATTERN = z.regexes.email

/** Customers pay by scanning the shop's QR code, so UPI is the only way. */
export function paymentMethodsFor(_settings?: StoreSettings, _area?: DeliveryArea): PaymentMethod[] {
  return ['upi']
}

export function checkoutSchema(
  settings: StoreSettings,
  now: Date,
  { area, leadTimeDays = 0 }: { area: DeliveryArea; leadTimeDays?: number },
) {
  const dates = availableDates(now, settings, leadTimeDays)
  const local = area === 'local'
  /** Fields that do not apply to this address are cleared. */
  const unused = z.string().transform(() => '')
  return z.object({
    name: z.string().trim()
      .min(2, 'Add your name so we know who the crumbs are for.')
      .max(80, 'Keep your name under 80 characters.'),
    phone: z.string().transform(normalisePhone).pipe(
      z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number, e.g. 98765 43210.'),
    ),
    email: z.string().trim().regex(EMAIL_PATTERN, 'Enter an email like name@example.com for your receipt.'),
    address: z.string().trim()
      .min(8, 'Add a house number and street so our rider can find you.')
      .max(300, 'Keep the address under 300 characters.'),
    city: z.string().trim().min(2, 'Add your city or town.').max(60, 'Keep the city under 60 characters.'),
    district: z.string().trim().min(2, 'Add your district.').max(60, 'Keep the district under 60 characters.'),
    /** Filled in from the pincode when it can be; the customer does not choose it. */
    state: z.string().trim().max(60, 'Keep the state under 60 characters.'),
    pincode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Pincodes have 6 digits.'),
    date: local ? z.string().refine((d) => dates.includes(d), 'Choose an available delivery date.') : unused,
    slotId: local
      ? z.string().refine((id) => settings.slots.some((s) => s.id === id), 'Choose a delivery slot.')
      : unused,
    note: z.string().trim().max(200, 'Keep the note under 200 characters.'),
    payment: z.enum(paymentMethodsFor(settings, area), 'Choose how you would like to pay.'),
  })
}

export type CheckoutInput = z.input<ReturnType<typeof checkoutSchema>>
export type CheckoutData = z.output<ReturnType<typeof checkoutSchema>>

export function partyEnquirySchema(settings: StoreSettings, now: Date) {
  const today = kitchenDate(now)
  return z.object({
    kind: z.enum(['party', 'corporate']),
    name: z.string().trim()
      .min(2, 'Add your name so we know who to reply to.')
      .max(80, 'Keep your name under 80 characters.'),
    company: z.string().trim().max(120, 'Keep the company name under 120 characters.'),
    date: z.string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, { error: 'Pick the date you need the order.', abort: true })
      .refine((d) => d > today, 'We bake to order, so choose tomorrow or later.'),
    headCount: z.string().trim().regex(/^[1-9]\d{0,4}$/, 'Add a rough head count, e.g. 25.'),
    city: z.string().refine((c) => settings.cities.includes(c), 'Choose a city we deliver to.'),
    details: z.string().trim().max(800, 'Keep this under 800 characters.'),
  })
}

export type PartyEnquiryInput = z.input<ReturnType<typeof partyEnquirySchema>>
export type PartyEnquiry = z.output<ReturnType<typeof partyEnquirySchema>>

export const newsletterSchema = z.object({
  email: z.string().trim().regex(EMAIL_PATTERN, 'Enter an email like name@example.com.'),
})

/** First message per field, keyed by field name. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? '')
    result[key] ??= issue.message
  }
  return result
}
