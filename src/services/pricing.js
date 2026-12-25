import { byId } from '../data/flowers.js'
import { accessories, zones } from '../data/options.js'
import { dimensions } from '../engine/placement.js'
export const money = (n) => 'NPR ' + n.toLocaleString('en-US')
export const coupons = { BLOOM10: 10, FLOREA15: 15 }
export const fees = { Petite: 150, Classic: 250, Grand: 450 }
export function price(d, settings = {}) {
  const size = dimensions(d).size,
    active = d.stems.length > 0
  const costs = {
    Flowers: d.stems.reduce((v, s) => v + (settings.prices?.[s.flower] ?? byId[s.flower].price), 0),
    Arranging: active && !d.loose ? fees[size] : 0,
    Wrapping: active ? [0, 170, 90, 80, 180, 260, 65, 110, 550, 650, 950, 880, 740][d.wrap] : 0,
    Ribbon: active ? [0, 60, 105, 125, 35, 75, 90, 150, 40][d.ribbon] : 0,
    Accessories: active ? d.extras.reduce((v, x) => v + accessories[x], 0) + (d.card ? 50 : 0) : 0,
  }
  return { size, costs, total: Object.values(costs).reduce((a, b) => a + b, 0) }
}
export function totals(cart, city, coupon, settings = {}) {
  const subtotal = cart.reduce((n, l) => n + l.qty * price(l.design, settings).total, 0)
  const discount = Math.floor((subtotal * (coupons[coupon] || 0)) / 100),
    delivery = subtotal ? (settings.zones?.[city] ?? zones[city] ?? 0) : 0
  return { subtotal, discount, delivery, total: subtotal + delivery - discount }
}
export function stockError(lines, settings = {}) {
  const counts = {}
  for (const { design, qty } of lines)
    for (const { flower } of design.stems) {
      counts[flower] = (counts[flower] || 0) + qty
      const f = byId[flower],
        limit = settings.stock?.[flower] ?? f.stock
      if (counts[flower] > limit)
        return f.name + ' has ' + limit + ' stems available. Reduce the quantity.'
    }
  return ''
}
