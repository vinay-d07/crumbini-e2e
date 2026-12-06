import 'server-only'
import { createHash } from 'node:crypto'
import { InputError } from '@crumbini/db'

const FOLDER = 'crumbini/payment-proofs'

/** Uploads an image to Cloudinary with a signed request and returns its https address. */
export async function uploadToCloudinary(image: Buffer, contentType: string): Promise<string> {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME?.trim()
  const key = process.env.CLOUDINARY_API_KEY?.trim()
  const secret = process.env.CLOUDINARY_API_SECRET?.trim()
  if (!cloud || !key || !secret) throw new Error('Cloudinary is not set up: add CLOUDINARY_* to .env.')

  const timestamp = String(Math.floor(Date.now() / 1000))
  // Parameters are signed in alphabetical order, joined with "&", followed by the secret.
  const signature = createHash('sha1').update(`folder=${FOLDER}&timestamp=${timestamp}${secret}`).digest('hex')
  const form = new FormData()
  form.set('file', `data:${contentType};base64,${image.toString('base64')}`)
  form.set('api_key', key)
  form.set('timestamp', timestamp)
  form.set('folder', FOLDER)
  form.set('signature', signature)

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
    method: 'POST', body: form, signal: AbortSignal.timeout(20_000),
  })
  const data = (await response.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } }
  if (!response.ok || !data.secure_url) {
    console.error('Cloudinary upload failed:', data.error?.message ?? response.status)
    throw new InputError('We could not save your screenshot. Please try again.')
  }
  return data.secure_url
}
