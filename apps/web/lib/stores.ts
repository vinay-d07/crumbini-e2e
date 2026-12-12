'use client'

import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { clampQuantity, lineKey, type Selections } from '@crumbini/core'
import type { BagLine, SeenPrice } from './types'

interface BagState {
  lines: BagLine[]
  add: (productId: string, selections: Selections, seen: SeenPrice, quantity?: number) => void
  /** Accepts today's prices and drops lines that have left the menu. */
  acknowledge: (current: ReadonlyMap<string, SeenPrice>) => void
  setQuantity: (key: string, quantity: number) => void
  remove: (key: string) => void
  clear: () => void
}

// Every store skips automatic hydration so the first client render matches the server.
// <StoreProvider> rehydrates them after mounting.
export const useBagStore = create<BagState>()(
  persist(
    (set) => ({
      lines: [],
      add: (productId, selections, seen, quantity = 1) =>
        set((state) => {
          const key = lineKey(productId, selections)
          const existing = state.lines.find((l) => l.key === key)
          if (!existing) {
            const line = { key, productId, selections, seen, quantity: clampQuantity(quantity) }
            return { lines: [...state.lines, line] }
          }
          return {
            lines: state.lines.map((l) =>
              l.key === key ? { ...l, seen, quantity: clampQuantity(l.quantity + quantity) } : l),
          }
        }),
      setQuantity: (key, quantity) =>
        set((state) => ({
          lines: state.lines.map((l) => (l.key === key ? { ...l, quantity: clampQuantity(quantity) } : l)),
        })),
      remove: (key) => set((state) => ({ lines: state.lines.filter((l) => l.key !== key) })),
      acknowledge: (current) =>
        set((state) => ({
          lines: state.lines.flatMap((l) => {
            const seen = current.get(l.key)
            return seen ? [{ ...l, seen }] : []
          }),
        })),
      clear: () => set({ lines: [] }),
    }),
    { name: 'crumbini-bag', version: 1, storage: createJSONStorage(() => localStorage), skipHydration: true },
  ),
)

export interface CheckoutDraft {
  name: string
  phone: string
  email: string
  /** The parts below joined together. Filled in just before sending. */
  address: string
  /** Full address, house or flat number. */
  house: string
  /** Street, road or area. */
  street: string
  landmark: string
  city: string
  district: string
  state: string
  pincode: string
  date: string
  slotId: string
  note: string
  payment: 'upi' | 'card' | 'cod'
  deliveryMethod: 'porter' | 'india_post'
  utr: string
  /** Where the customer put the pin on the map. Porter only. */
  lat: number | null
  lng: number | null
}

const emptyDraft: CheckoutDraft = {
  name: '', phone: '', email: '', address: '', house: '', street: '', landmark: '', city: '', district: '', state: '', pincode: '', date: '', slotId: '', note: '',
  payment: 'upi', deliveryMethod: 'porter', utr: '', lat: null, lng: null,
}

interface DraftState {
  draft: CheckoutDraft
  update: (patch: Partial<CheckoutDraft>) => void
}

export const useDraftStore = create<DraftState>()(
  persist(
    (set) => ({
      draft: emptyDraft,
      update: (patch) => set((state) => ({ draft: { ...state.draft, ...patch } })),
    }),
    {
      name: 'crumbini-checkout', version: 2, storage: createJSONStorage(() => localStorage), skipHydration: true,
      // Version 1 split the address into more boxes: fold them into the new ones.
      migrate: (saved, version) => {
        const state = (saved ?? {}) as { draft?: Record<string, unknown> }
        if (version < 2 && state.draft) {
          const d = state.draft
          const join = (...parts: unknown[]) => parts.filter((p) => typeof p === 'string' && p.trim()).join(', ')
          state.draft = { ...d, house: join(d.house, d.building), street: join(d.street, d.area) }
          delete state.draft.building
          delete state.draft.area
        }
        return state as unknown as DraftState
      },
      merge: (saved, current) => ({
        ...current,
        draft: { ...current.draft, ...(saved as Partial<DraftState> | undefined)?.draft },
      }),
    },
  ),
)

interface UiState {
  drawerOpen: boolean
  toast: { id: number; name: string } | null
  openDrawer: () => void
  closeDrawer: () => void
  showToast: (name: string) => void
  hideToast: () => void
}

export const useUiStore = create<UiState>()((set) => ({
  drawerOpen: false,
  toast: null,
  openDrawer: () => set({ drawerOpen: true, toast: null }),
  closeDrawer: () => set({ drawerOpen: false }),
  showToast: (name) => set((s) => ({ toast: { id: (s.toast?.id ?? 0) + 1, name } })),
  hideToast: () => set({ toast: null }),
}))
