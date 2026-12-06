// The doorway the storefront's server uses. Browsers never call these routes
// and never see the key.
import 'server-only'
import { createHash, timingSafeEqual } from 'node:crypto'
import { ConfigError, InputError, allowAttempt } from '@crumbini/db'

const digest = (value: string) => createHash('sha256').update(value).digest()

function authorised(request: Request): boolean {
  const key = process.env.STOREFRONT_API_KEY?.trim() ?? ''
  if (key.length < 32) throw new ConfigError('STOREFRONT_API_KEY must be at least 32 characters.')
  return timingSafeEqual(digest(request.headers.get('authorization') ?? ''), digest(`Bearer ${key}`))
}

export const failure = (status: number, error: string, fields?: Record<string, string>) =>
  Response.json({ error, ...(fields ? { fields } : {}) }, { status })

/** Checks the key and turns errors into safe responses. */
export async function storeRoute(request: Request, work: () => Promise<Response>): Promise<Response> {
  try {
    if (!authorised(request)) return failure(401, 'Not allowed.')
    return await work()
  } catch (error) {
    if (error instanceof InputError) return failure(422, error.message, error.fields)
    console.error(error)
    return failure(error instanceof ConfigError ? 503 : 500, 'Something went wrong.')
  }
}

export async function body(request: Request, maxBytes = 64 * 1024): Promise<Record<string, unknown>> {
  const raw = await request.text()
  if (raw.length > maxBytes) throw new InputError('That request is too large.')
  try {
    const value: unknown = JSON.parse(raw)
    if (value && typeof value === 'object') return value as Record<string, unknown>
  } catch {
    // Falls through to the message below.
  }
  throw new InputError('That request could not be read.')
}

const MINUTE = 60_000

/** Per-visitor limits. The storefront passes the visitor's address along with the key. */
export async function tooMany(
  request: Request,
  name: string,
  limit: number,
  minutes: number,
  subject = request.headers.get('x-client-ip') ?? 'unknown',
): Promise<Response | null> {
  const allowed = await allowAttempt(`${name}:${subject.slice(0, 100)}`, limit, minutes * MINUTE)
  return allowed ? null : failure(429, 'Too many tries. Please wait a few minutes and try again.')
}
