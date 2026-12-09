import type { StoreSettings } from './types'

/** Money is in paise. Everything marked PLACEHOLDER must be confirmed by the owner. */
export const storeSettings: StoreSettings = {
  // Approximate: J.P. Nagar 2nd Phase. Set the exact pin in the admin app (Settings).
  shop: {
    lat: 12.9082,
    lng: 77.5861,
    address: 'Miss Crumbini Bakehouse, 8th Cross, Central Mall, 1753, 17th Main Rd, near Thirumala Temple, 2nd Phase, J. P. Nagar, Bengaluru 560078',
  },
  storeClosed: { closed: false, message: 'Bringing you something new. We will be back soon!' },
  // Starting rates, all editable in the admin app.
  localDelivery: { baseFee: 5000, baseKm: 3, perKm: 1500, maxKm: 15, roadFactor: 1.3 },
  // PLACEHOLDER: approximate Speed Post rates by distance band (up to 200 / 1000 / 2000 km, and beyond).
  // Check against the post office and edit in the admin app.
  indiaPost: {
    homeState: 'Karnataka',
    slabs: {
      near: [{ upToGrams: 500, fee: 7000 }, { upToGrams: 1000, fee: 11000 }, { upToGrams: 2000, fee: 16000 }],
      mid: [{ upToGrams: 500, fee: 11000 }, { upToGrams: 1000, fee: 17000 }, { upToGrams: 2000, fee: 25000 }],
      far: [{ upToGrams: 500, fee: 15000 }, { upToGrams: 1000, fee: 23000 }, { upToGrams: 2000, fee: 34000 }],
      remote: [{ upToGrams: 500, fee: 19000 }, { upToGrams: 1000, fee: 29000 }, { upToGrams: 2000, fee: 43000 }],
    },
    extraPer500g: { near: 3500, mid: 5500, far: 7500, remote: 9500 },
    packingFee: 2000,
  },
  deliveryFee: 4000, // Shown before an address is known. The real fee comes from the distance.
  freeDeliveryAbove: 99900, // PLACEHOLDER
  outstation: {
    deliveryFee: 4900, // PLACEHOLDER: posting outside Bengaluru
    freeDeliveryAbove: 99900, // PLACEHOLDER
  },
  taxPercent: 5, // PLACEHOLDER: confirm with GST details
  codEnabled: false, // Stays off until the owner decides (SRS section 9).
  cities: ['Bengaluru'], // Where the kitchen delivers directly.
  slots: [ // PLACEHOLDER
    { id: '12-14', start: '12:00', end: '14:00' },
    { id: '16-18', start: '16:00', end: '18:00' },
    { id: '19-21', start: '19:00', end: '21:00' },
  ],
  // PLACEHOLDER: not in the specification. Real cut-offs and capacity are still to come.
  preorderWindow: { minDaysAhead: 1, maxDaysAhead: 7 },
  contact: {
    phone: '+91 81979 61806',
    whatsapp: '918197961806',
    email: 'misscrumbini@gmail.com',
    instagram: 'miss.crumbini',
  },
}
