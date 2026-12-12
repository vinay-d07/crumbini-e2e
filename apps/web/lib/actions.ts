'use server'

// Everything the browser can ask the shop to save or look up. The admin app
// checks every value again; nothing here is trusted just because it arrived.
import { headers } from 'next/headers'
import type { DeliveryQuote, DeliveryMethod, Order, OrderRequest, PartyEnquiryInput, Totals } from '@crumbini/core'
import { ApiError, adminJson } from '@/lib/api'

async function send<T>(path: string, body: unknown): Promise<T> {
  const sent = await headers()
  // Behind Cloudflare, cf-connecting-ip is set by Cloudflare and cannot be forged by a visitor.
  // x-forwarded-for is the fallback for local runs.
  const address = sent.get('cf-connecting-ip')?.trim() || sent.get('x-forwarded-for')?.split(',')[0]?.trim()
  return adminJson<T>(path, { body, clientAddress: address || 'local' })
}

/** Messages the admin app wrote for customers; anything else stays private. */
function publicMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && (error.status === 422 || error.status === 429)) return error.message
  console.error(error)
  return fallback
}

const UNREACHABLE = 'We could not reach the kitchen.'

/** Says what actually went wrong with a delivery fee request, without exposing internals. */
function quoteFailure(error: unknown): string {
  console.error('Delivery fee request failed:', error)
  if (error instanceof ApiError) {
    if (error.status === 422 || error.status === 429) return error.message
    if (error.status === 401) return 'The shop and its kitchen server do not agree on their access key (401). The owner needs to check STOREFRONT_API_KEY.'
    if (error.status === 503) return `The kitchen server is not set up fully (503): ${error.message}`
    return `The kitchen server hit a problem while working out the fee (${error.status}). Please try again in a minute.`
  }
  const name = error instanceof Error ? error.name : ''
  if (name === 'TimeoutError' || name === 'AbortError') {
    return 'Finding your address took too long. Please place the pin on the map yourself and try again.'
  }
  return 'We could not reach the kitchen server to work out the fee. Check your connection and try again.'
}

export type PlaceOrderResult =
  | { ok: true; token: string }
  | { ok: false; message: string; refresh: boolean }

export async function placeOrder(request: OrderRequest): Promise<PlaceOrderResult> {
  try {
    const result = await send<
      { ok: true; token: string } | { ok: false; problem: { code: string; message: string; fields?: Record<string, string> } }
    >('/orders', request)
    if (result.ok) return { ok: true, token: result.token }
    const { code, message, fields } = result.problem
    return {
      ok: false,
      message: Object.values(fields ?? {})[0] ?? message,
      // The menu moved on, so the page needs today's copy.
      refresh: code !== 'invalid',
    }
  } catch (error) {
    return { ok: false, message: publicMessage(error, UNREACHABLE), refresh: false }
  }
}

export type QuoteResult =
  | {
      ok: true
      delivery: DeliveryQuote
      totals: Totals
      closed: boolean
      coupon: { ok: true; code: string; label: string } | { ok: false; code: string; message: string } | null
    }
  | { ok: false; message: string }

export interface QuoteRequest {
  lines: OrderRequest['lines']
  deliveryMethod: DeliveryMethod
  pincode: string
  address: string
  city: string
  state: string
  phone: string
  couponCode: string
  lat: number | null
  lng: number | null
}

/** The delivery fee and coupon, worked out by the kitchen's server. */
export async function quoteOrder(request: QuoteRequest): Promise<QuoteResult> {
  try {
    return { ok: true, ...(await send<Omit<Extract<QuoteResult, { ok: true }>, 'ok'>>('/quote', request)) }
  } catch (error) {
    return { ok: false, message: quoteFailure(error) }
  }
}

export type ProofResult = { ok: true; url: string } | { ok: false; message: string }

/** Saves the payment screenshot (a data URL the browser already shrank). */
export async function uploadProof(image: string): Promise<ProofResult> {
  try {
    const { url } = await send<{ url: string }>('/proof', { image })
    return { ok: true, url }
  } catch (error) {
    return { ok: false, message: publicMessage(error, 'We could not save your screenshot. Please try again.') }
  }
}

export type LookupResult = { ok: true; token: string } | { ok: false; message: string }

export async function lookupOrder(number: string, phone: string): Promise<LookupResult> {
  try {
    const { token } = await send<{ token: string | null }>('/orders/lookup', { number, phone })
    return token
      ? { ok: true, token }
      : { ok: false, message: 'We can’t find an order with that ID and mobile number.' }
  } catch (error) {
    return { ok: false, message: publicMessage(error, `${UNREACHABLE} Please try again.`) }
  }
}

export type OrderSummaries = { ok: true; orders: { token: string; order: Order }[] } | { ok: false }

export async function orderSummaries(tokens: string[]): Promise<OrderSummaries> {
  try {
    const { orders } = await send<{ orders: { token: string; order: Order }[] }>('/orders/summaries', { tokens })
    return { ok: true, orders }
  } catch (error) {
    console.error(error)
    return { ok: false }
  }
}

export async function subscribe(email: string): Promise<{ saved: boolean }> {
  try {
    await send('/newsletter', { email })
    return { saved: true }
  } catch (error) {
    console.error(error)
    return { saved: false }
  }
}

/** The customer still sends their message themselves, so a failure here is not shown. */
export async function recordEnquiry(enquiry: PartyEnquiryInput): Promise<void> {
  try {
    await send('/enquiries', enquiry)
  } catch (error) {
    console.error(error)
  }
}

export type LocateResult =
  | { ok: true; lat: number; lng: number; precision: 'address' | 'area' | 'pincode' }
  | { ok: false }

/** Guesses where an address is on the map. The customer then checks and moves the pin. */
export async function locateAddress(address: string, city: string, pincode: string): Promise<LocateResult> {
  try {
    const result = await send<{ found: boolean; lat?: number; lng?: number; precision?: 'address' | 'area' | 'pincode' }>(
      '/locate', { address, city, pincode },
    )
    return result.found ? { ok: true, lat: result.lat!, lng: result.lng!, precision: result.precision ?? 'address' } : { ok: false }
  } catch (error) {
    console.error(error)
    return { ok: false }
  }
}

export type PincodeResult = { found: true; state: string; district: string } | { found: false }

/** District and state of a pincode, for filling in the address. Never throws. */
export async function lookupPincode(pincode: string): Promise<PincodeResult> {
  try {
    return await send<PincodeResult>('/pincode', { pincode })
  } catch (error) {
    console.error('Pincode lookup failed:', error instanceof Error ? error.message : error)
    return { found: false }
  }
}
