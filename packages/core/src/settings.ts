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
  localDelivery: { baseFee: 4000, baseKm: 3, perKm: 1200, maxKm: 15, roadFactor: 1.3 },
  // PLACEHOLDER: approximate Speed Post rates. Check against the post office and edit in the admin app.
  indiaPost: {
    homeState: 'Karnataka',
    slabs: {
      state: [{ upToGrams: 500, fee: 6000 }, { upToGrams: 1000, fee: 9000 }, { upToGrams: 2000, fee: 13000 }],
      metro: [{ upToGrams: 500, fee: 8000 }, { upToGrams: 1000, fee: 12000 }, { upToGrams: 2000, fee: 18000 }],
      rest: [{ upToGrams: 500, fee: 9000 }, { upToGrams: 1000, fee: 14000 }, { upToGrams: 2000, fee: 21000 }],
    },
    extraPer500g: { state: 3000, metro: 4000, rest: 5000 },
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
    instagram: 'mscrumbini', // PLACEHOLDER
  },
}
