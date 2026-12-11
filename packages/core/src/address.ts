import { z } from 'zod'

// The address is typed in parts, then saved and shown as one line.
const part = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`)
const required = (min: number, max: number, message: string) => part(max).min(min, message)

/** The limits add up to less than the 300 characters the order allows. */
export const addressShape = {
  house: required(1, 30, 'Add your flat or house number.'),
  building: part(50),
  street: required(3, 80, 'Add your street or road.'),
  area: required(3, 60, 'Add your area or locality.'),
  landmark: part(60),
}

export type AddressParts = Record<keyof typeof addressShape, string>

/** The area goes last, because the map search leans on the end of the address. */
export function composeAddress({ house, building, street, landmark, area }: AddressParts): string {
  const near = landmark.trim().replace(/^near\s+/i, '')
  return [house, building, street, near && `Near ${near}`, area]
    .map((value) => value.trim())
    .filter(Boolean)
    .join(', ')
}

export const INDIAN_STATES: readonly string[] = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh',
  'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep',
  'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry',
  'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand',
  'West Bengal',
]
