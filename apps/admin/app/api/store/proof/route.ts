import sharp from 'sharp'
import { InputError } from '@crumbini/db'
import { uploadToCloudinary } from '@/lib/cloudinary'
import { body, storeRoute, tooMany } from '@/lib/store-api'

const MAX_JSON = 3 * 1024 * 1024
const DATA_URL = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/

export function POST(request: Request) {
  return storeRoute(request, async () => {
    const limited = await tooMany(request, 'proof', 10, 15)
    if (limited) return limited
    const { image } = await body(request, MAX_JSON)
    const match = typeof image === 'string' ? DATA_URL.exec(image) : null
    if (!match) throw new InputError('Choose a JPEG, PNG or WebP screenshot.', { proof: 'Choose a JPEG, PNG or WebP screenshot.' })
    let clean: Buffer
    try {
      // Re-encoding proves it is a real image and drops any hidden data.
      clean = await sharp(Buffer.from(match[1]!, 'base64'), { limitInputPixels: 50_000_000 })
        .rotate()
        .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 80 })
        .toBuffer()
    } catch {
      throw new InputError('That file could not be read as an image.', { proof: 'That file could not be read as an image.' })
    }
    return Response.json({ url: await uploadToCloudinary(clean, 'image/jpeg') })
  })
}
