'use client'
import { create } from 'zustand'
import { blank, compose, uid } from '../engine/design.js'
import {
  StorageService as db,
  WishlistService,
  BouquetService,
  OrderService,
} from '../services/local.js'
import { stockError } from '../services/pricing.js'
const defaults = {
  orders: [],
  cart: [],
  settings: {},
  wishlist: [],
  saved: [],
  recent: [],
  profile: {},
  coupon: '',
  draft: null,
  newsletter: '',
}
let timer
export const useShop = create((set, get) => ({
  ...defaults,
  ready: false,
  panel: '',
  toast: '',
  past: [],
  future: [],
  init() {
    if (get().ready) return
    const saved = db.read('shop', {})
    const restored = Object.fromEntries(
      Object.keys(defaults).map((k) => [k, saved[k] ?? defaults[k]]),
    )
    set({ ...restored, draft: BouquetService.restore(restored.draft) || blank(), ready: true })
  },
  notify(toast) {
    clearTimeout(timer)
    set({ toast })
    timer = setTimeout(() => set({ toast: '' }), 3300)
  },
  open: (panel) => set({ panel }),
  put(patch) {
    if (!get().ready) get().init()
    set(patch)
    const state = get()
    if (!db.write('shop', Object.fromEntries(Object.keys(defaults).map((k) => [k, state[k]]))))
      state.notify('Browser storage full or disabled. Changes are temporary.')
  },
  wish(id) {
    get().put({ wishlist: WishlistService.toggle(get().wishlist, id) })
  },
  add(design, qty = 1, editId) {
    const { cart, settings, notify, put, open } = get()
    if (!design.stems.length) return notify('Choose a stem first.')
    const id = editId || uid()
    const next = [{ id, design, qty }, ...cart.filter((l) => l.id !== id)]
    const error = stockError(next, settings)
    if (error) {
      notify(error)
      return false
    }
    put({ cart: next })
    open('cart')
    return true
  },
  quantity(id, qty) {
    const next = get()
      .cart.map((l) => (l.id === id ? { ...l, qty } : l))
      .filter((l) => l.qty > 0)
    const error = stockError(next, get().settings)
    if (error && qty > get().cart.find((l) => l.id === id).qty) return get().notify(error)
    get().put({ cart: next })
  },
  load(d) {
    set({ past: [], future: [] })
    get().put({ draft: d })
  },
  change(patch, reflow = false) {
    const { draft, past, settings, put, notify } = get()
    let d = {
      ...draft,
      ...patch,
      loose: false,
      previewKey: undefined,
      quantities: undefined,
      breakdown: undefined,
    }
    if (d.stems.length > 50) return notify('A design holds up to 50 stems.')
    const error = stockError([{ design: d, qty: 1 }], settings)
    if (error && d.stems.length > draft.stems.length) return notify(error)
    if (reflow) d = compose(d)
    set({ past: [...past.slice(-39), draft], future: [] })
    put({ draft: d })
  },
  undo(back = true) {
    const { past, future, draft, put } = get(),
      a = back ? past : future,
      b = back ? future : past
    if (a.length) {
      set({ [back ? 'past' : 'future']: a.slice(0, -1), [back ? 'future' : 'past']: [...b, draft] })
      put({ draft: a.at(-1) })
    }
  },
  save(d) {
    const row = BouquetService.snapshot(d, get().settings)
    get().put({ saved: [row, ...get().saved.filter((x) => x.id !== row.id)] })
    get().notify('Saved to your bouquets')
  },
  checkout(delivery) {
    const state = get(),
      error = stockError(state.cart, state.settings)
    if (error || !state.cart.length) {
      state.notify(error || 'Your bag is empty.')
      return
    }
    const order = OrderService.create(state, delivery)
    state.put({ orders: [order, ...state.orders], cart: [], coupon: '' })
    return order.id
  },
}))
