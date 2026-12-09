import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { collections, type AdminDoc } from './collections'
import { InputError } from './errors'
import { allowAttempt, clearAttempts } from './rate-limit'

export const SESSION_HOURS = 12
export const MIN_PASSWORD_LENGTH = 12
const LOGIN_WINDOW_MS = 15 * 60 * 1000
const MAX_PER_EMAIL = 5
const MAX_PER_ADDRESS = 20

const COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, 32, COST, (error, key) => (error ? reject(error) : resolve(key)))
  })
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await derive(password, salt)
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [kind, salt, hash] = stored.split('$')
  if (kind !== 'scrypt' || !salt || !hash) return false
  const expected = Buffer.from(hash, 'base64')
  const actual = await derive(password, Buffer.from(salt, 'base64'))
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

const normaliseEmail = (email: string) => email.trim().toLowerCase()

export async function findOwner(email: string): Promise<AdminDoc | null> {
  const { admins } = await collections()
  return admins.findOne({ email: normaliseEmail(email) })
}

/** Creates the owner, or replaces their password and signs them out everywhere. */
export async function saveOwner(email: string, password: string): Promise<void> {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new InputError('Enter a valid email address.')
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new InputError(`Use a password of at least ${MIN_PASSWORD_LENGTH} characters.`)
  }
  const { admins, sessions } = await collections()
  const doc = await admins.findOneAndUpdate(
    { email: normaliseEmail(email) },
    {
      $set: { passwordHash: await hashPassword(password) },
      // Accounts made while sign-in still asked for a code carry these; they are no longer used.
      $unset: { totpSecret: '', lastTotpStep: '' },
      $setOnInsert: { _id: randomUUID(), role: 'owner', createdAt: new Date() },
    },
    { upsert: true, returnDocument: 'after' },
  )
  if (doc) await sessions.deleteMany({ adminId: doc._id })
}

export type LoginResult =
  | { ok: true; token: string; expiresAt: Date }
  | { ok: false; reason: 'invalid' | 'too_many' }

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

/** Compared against when no account matches, so both cases take about as long. */
let decoy: Promise<string> | undefined

export async function logIn(
  { email, password, address }: { email: string; password: string; address: string },
  now = Date.now(),
): Promise<LoginResult> {
  const emailKey = `login-email:${normaliseEmail(email).slice(0, 200)}`
  const withinAddress = await allowAttempt(`login-ip:${address}`, MAX_PER_ADDRESS, LOGIN_WINDOW_MS, now)
  const withinEmail = await allowAttempt(emailKey, MAX_PER_EMAIL, LOGIN_WINDOW_MS, now)
  if (!withinAddress || !withinEmail) return { ok: false, reason: 'too_many' }

  const admin = await findOwner(email)
  decoy ??= hashPassword(randomBytes(24).toString('hex'))
  const passwordOk = await verifyPassword(password.slice(0, 200), admin?.passwordHash ?? (await decoy))
  if (!admin || !passwordOk) return { ok: false, reason: 'invalid' }

  const { sessions } = await collections()
  await clearAttempts(emailKey, LOGIN_WINDOW_MS, now)
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(now + SESSION_HOURS * 60 * 60 * 1000)
  await sessions.insertOne({ _id: hashToken(token), adminId: admin._id, expiresAt })
  return { ok: true, token, expiresAt }
}

export interface SignedInAdmin {
  id: string
  email: string
  role: 'owner'
}

export async function getSessionAdmin(token: string, now = new Date()): Promise<SignedInAdmin | null> {
  if (!token) return null
  const { admins, sessions } = await collections()
  const session = await sessions.findOne({ _id: hashToken(token), expiresAt: { $gt: now } })
  if (!session) return null
  const admin = await admins.findOne({ _id: session.adminId })
  if (!admin) return null
  return { id: admin._id, email: admin.email, role: admin.role }
}

export async function logOut(token: string): Promise<void> {
  const { sessions } = await collections()
  await sessions.deleteOne({ _id: hashToken(token) })
}
