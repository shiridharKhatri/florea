import { describe, it, expect } from 'vitest'
import { blank, compose, decode, encode, stem, valid } from '../../src/engine/design.js'
import { dimensions, overlap } from '../../src/engine/placement.js'
import { flowers } from '../../src/data/flowers.js'
import { bouquets, recipe } from '../../src/data/bouquets.js'
import { styles } from '../../src/data/options.js'
import { stockError, price, totals } from '../../src/services/pricing.js'
import { recommend } from '../../src/services/recommendations.js'
import { BouquetService } from '../../src/services/local.js'
const design = (n) =>
  compose({ ...blank(), stems: Array.from({ length: n }, (_, i) => stem(flowers[i % 25], i)) })
describe('Arrangement', () => {
  for (const size of [1, 3, 5, 10, 20, 30, 50])
    it('restores and fits ' + size + ' stems', () => {
      const d = design(size)
      expect(valid(d)).toBe(true)
      expect(dimensions(d).span).toBeLessThan(0.65)
      expect(decode(encode(d))).toEqual(d)
      expect(compose(d).stems).toEqual(d.stems)
      if (size < 50)
        expect(
          design(size + 1)
            .stems.slice(0, -1)
            .map((s) => s.position),
        ).toEqual(d.stems.map((s) => s.position))
    })
  it('preserves manual positions in every template', () => {
    const d = design(10)
    Object.assign(d.stems[2], { manual: true, position: [0.1, 0.2, 0.04] })
    for (const style of styles)
      expect(compose({ ...d, style }).stems[2].position).toEqual([0.1, 0.2, 0.04])
  })
  it('uses Euclidean sphere penetration', () =>
    expect(overlap({ radius: 4, position: [0, 0, 0] }, { radius: 2, position: [3, 4, 0] })).toBe(1))
  it('rejects invalid paths, counts and untrusted option keys', () => {
    expect(() => decode('bad')).toThrow()
    expect(valid(design(51))).toBe(false)
    expect(valid({ ...design(5), extras: ['__proto__'] })).toBe(false)
  })
  it('restores a snapshot with unicode and quantities', () => {
    const d = BouquetService.snapshot({ ...design(12), card: 'माया' })
    expect(BouquetService.restore(decode(encode(d)))).toEqual(d)
  })
})
describe('Commerce', () => {
  it('adds everything as integer rupees', () => {
    const d = { ...design(1), extras: ['Tea tin'], card: 'Thanks' }
    expect(price(d).total).toBe(1210)
    expect(totals([{ qty: 2, design: d }], 'Lalitpur', 'BLOOM10')).toEqual({
      subtotal: 2420,
      delivery: 250,
      discount: 242,
      total: 2428,
    })
  })
  it('enforces aggregate stock across lines', () => {
    const line = { design: design(1), qty: 3 }
    expect(stockError([line, line], { stock: { 'garden-rose': 5 } })).toContain('5')
    expect(stockError([line, line], { stock: { 'garden-rose': 6 } })).toBe('')
  })
  it('reconstructs every recipe and size', () => {
    for (const p of bouquets)
      for (const size of p.options) {
        const d = recipe(p, size)
        expect(valid(d)).toBe(true)
        if (size === 'Signature') expect(price(d).total).toEqual(p.price)
      }
  })
  it('respects exclusions, budget and availability', () => {
    for (const budget of [1000, 2500, 5000]) {
      const ideas = recommend(
        { color: 'Blush', budget, occasion: 'Birthday', avoid: ['tulip'] },
        { stock: { peony: 0 } },
      )
      expect(ideas).toHaveLength(3)
      for (const d of ideas) {
        expect(price(d).total).toBeLessThanOrEqual(budget)
        expect(d.stems.some((s) => ['tulip', 'peony'].includes(s.flower))).toBe(false)
      }
    }
  })
})
