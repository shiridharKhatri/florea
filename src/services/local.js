import { flowers, byId } from '../data/flowers.js'
import { bouquets, recipe } from '../data/bouquets.js'
import { blank, compose, stem, uid, valid, groups } from '../engine/design.js'
import { price, totals, stockError } from './pricing.js'
export const products = [...flowers, ...bouquets]
export const ProductService = {
  find: (id) => products.find((p) => p.id === id),
  design(p, option = p.options[0]) {
    return p.rows
      ? recipe(p, option)
      : compose({
          ...blank(),
          id: p.id,
          name: p.name,
          stems: [stem(p, 0, option)],
          loose: true,
          wrap: 0,
          ribbon: 0,
          option,
        })
  },
  href: (p) => '/' + (p.rows ? 'bouquets' : 'flowers') + '/' + p.id + '/',
}
export const StorageService = {
  read(key, initial) {
    try {
      return JSON.parse(localStorage.getItem('florea1:' + key)) ?? initial
    } catch {
      return initial
    }
  },
  write(key, value) {
    try {
      localStorage.setItem('florea1:' + key, JSON.stringify(value))
      return true
    } catch {
      return false
    }
  },
}
export const PricingService = { price, totals }
export const InventoryService = {
  stockError,
  available: (f, settings) => settings.stock?.[f.id] ?? f.stock,
}
export const WishlistService = {
  toggle: (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [id, ...list]),
}
export const CustomerService = {
  profile: ({ customer = '', email = '', phone = '', city = 'Pokhara' }) => ({
    customer,
    email,
    phone,
    city,
  }),
}
export const BouquetService = {
  restore: (d) => (valid(d) ? d : null),
  snapshot(d, settings) {
    if (!valid(d)) throw Error('Invalid bouquet')
    return {
      ...d,
      updated: new Date().toISOString(),
      quantities: groups(d),
      breakdown: price(d, settings),
      preview: d.stems.map((s) => byId[s.flower].thumbnail),
    }
  },
}
export const statuses = [
  'New',
  'Accepted',
  'Preparing',
  'Ready for delivery',
  'Delivered',
  'Declined',
]
export const OrderService = {
  create({ cart, settings, coupon }, delivery) {
    return {
      id: 'FL-' + uid().slice(0, 8).toUpperCase(),
      created: new Date().toISOString(),
      status: 'New',
      delivery,
      lines: cart.map((l) => ({ ...l, design: BouquetService.snapshot(l.design, settings) })),
      bill: totals(cart, delivery.city, coupon, settings),
    }
  },
}
