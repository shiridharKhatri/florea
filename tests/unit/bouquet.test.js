import { describe, it, expect } from 'vitest'
import { blank, compose, stem } from '../../src/engine/design.js'
import { overlap } from '../../src/engine/placement.js'
import { axis, floor, girth, leaves, rims, stemPoints } from '../../src/engine/stems.js'
import * as T from 'three'
import { breach, CARD, fit, mount, side, tag, wrapping } from '../../src/engine/wrapping.js'
import { frame, outline } from '../../src/engine/framing.js'
import { bouquets, recipe } from '../../src/data/bouquets.js'
import { byId, flowers } from '../../src/data/flowers.js'
import { styles } from '../../src/data/options.js'
const design = (n, more = {}) =>
  compose({
    ...blank(),
    ...more,
    stems: Array.from({ length: n }, (_, i) => stem(flowers[(i * 7) % flowers.length], i)),
  })
const front = [0, 0.56, 1]
describe('Fitted paper', () => {
  it('keeps every stem and leaf of the catalogue inside the sheet', () => {
    for (const p of bouquets) {
      const d = recipe(p)
      if (d.wrap > 0 && d.wrap < 8) expect(breach(d), p.id).toBeLessThan(0)
    }
  })
  it('holds for every arrangement style and stem count', () => {
    for (const style of styles)
      for (const n of [1, 2, 7, 20, 50])
        expect(breach(design(n, { style, wrap: 1 })), style + n).toBeLessThan(0)
  })
  it('opens wider for a bigger bouquet', () => {
    const wide = (n) => Math.max(...fit(design(n)).wide)
    expect(wide(30)).toBeGreaterThan(wide(3))
  })
  it('never lets two layers cross', () => {
    // Compare the sheets at equal angles and heights, from the skirt up to the rim.
    const levels = [-0.12, -0.05, -0.01, 0.01, 0.05, 0.1, 0.15, 0.2]
    for (const wrap of [1, 2, 4, 6]) {
      const sheet = wrapping(design(12, { wrap }))
      const [inner, outer] = sheet.groups.map(({ start, count }) => {
        const used = [...new Set(sheet.index.slice(start, start + count))].sort((a, b) => a - b),
          point = (i) => sheet.position.slice(i * 3, i * 3 + 3),
          // The first row ends where the height changes column by column at the skirt.
          columns = used.findIndex((i, k) => k && point(i)[1] > point(used[k - 1])[1] + 0.004),
          near = new Map()
        for (let c = 0; c < columns; c++) {
          const line = []
          for (let k = c; k < used.length; k += columns) line.push(point(used[k]))
          const angle = Math.round(Math.atan2(line[0][2], line[0][0]) * 1000)
          levels.forEach((y, l) => {
            const k = line.findIndex((q) => q[1] >= y)
            if (k < 1) return
            const [a, b] = [line[k - 1], line[k]],
              t = (y - a[1]) / (b[1] - a[1]),
              r = Math.hypot(a[0], a[2]) * (1 - t) + Math.hypot(b[0], b[2]) * t,
              key = angle + '/' + l
            near.set(key, [...(near.get(key) || []), r])
          })
        }
        return near
      })
      let shared = 0
      for (const [key, radii] of outer) {
        if (!inner.has(key)) continue
        shared++
        expect(Math.min(...radii), key).toBeGreaterThan(Math.max(...inner.get(key)))
      }
      expect(shared).toBeGreaterThan(900)
    }
  })
  it('emits finite geometry with valid faces', () => {
    for (let wrap = 1; wrap < 8; wrap++) {
      const { position, index, uv, color } = wrapping(design(9, { wrap }))
      expect([...position, ...uv, ...color].every(Number.isFinite)).toBe(true)
      expect(index.reduce((a, b) => Math.max(a, b), 0)).toBeLessThan(position.length / 3)
    }
  })
})
describe('Stems and vessels', () => {
  it('joins each stem to the back of its bloom', () => {
    const d = design(12)
    d.stems.forEach((s, i) => {
      const line = stemPoints(s, i, 20),
        end = line.at(-1),
        dir = end.clone().sub(line.at(-2)).normalize()
      expect(end.toArray()).toEqual(s.position.map((v) => expect.closeTo(v, 6)))
      expect(dir.dot(axis(s))).toBeGreaterThan(0.98)
      expect(girth(s)).toBeGreaterThan(0.001)
    })
  })
  it('leans every head outward from the centre', () => {
    for (const s of design(20).stems) {
      const [x, , z] = s.position
      if (Math.hypot(x, z) < 0.05) continue
      const a = axis(s)
      expect(a.x * x + a.z * z, s.flower).toBeGreaterThan(-0.004)
    }
  })
  it('strips leaves below the rim and widens the vessel for its stems', () => {
    for (let wrap = 8; wrap < 13; wrap++) {
      const d = design(16, { wrap })
      expect(leaves(d).every((l) => l.tip.y >= rims[wrap])).toBe(true)
      expect(floor(wrap)).toBeGreaterThan(-0.15)
      expect(mount(d).width).toBeGreaterThanOrEqual(mount(design(1, { wrap })).width)
    }
  })
  it('keeps closed cups clear of their neighbours', () => {
    const d = compose({
      ...blank(),
      stems: Array.from({ length: 12 }, (_, i) => stem(byId.tulip, i)),
    })
    const balls = d.stems.map((s) => ({ position: s.position, radius: 0.028 * s.scale }))
    balls.forEach((a, i) =>
      balls.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBeLessThan(0.004)),
    )
  })
})
describe('Greeting card', () => {
  const face = (d) => {
    const { position, lean, turn } = tag(d)
    return new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(-lean, turn, -0.05, 'YXZ'))
      .setPosition(...position)
      .invert()
  }
  const within = (x, y) => x > 0 && x < CARD.wide && y > 0 && y < CARD.tall
  it('hangs clear of every container', () => {
    for (const wrap of [8, 9, 10, 11, 12])
      for (const n of [1, 12, 50]) {
        const d = design(n, { wrap }),
          { width } = mount(d),
          m = face(d)
        for (let y = -0.1; y < 0.1; y += 0.004)
          for (let a = -1.6; a < 1.6; a += 0.03) {
            const r = side(wrap, y) * width,
              v = new T.Vector3(r * Math.sin(a), y, wrap === 9 ? r : r * Math.cos(a)).applyMatrix4(
                m,
              )
            if (within(v.x, v.y)) expect(v.z).toBeLessThan(-0.001)
          }
      }
  })
  it('is never cut by the paper', () => {
    for (const wrap of [1, 2, 3, 4, 5, 6, 7])
      for (const n of [1, 12, 50]) {
        const d = design(n, { wrap }),
          { position, index } = wrapping(d),
          m = face(d),
          at = (i) => new T.Vector3().fromArray(position, i * 3).applyMatrix4(m)
        let cuts = 0
        for (let i = 0; i < index.length; i += 3) {
          const corner = [at(index[i]), at(index[i + 1]), at(index[i + 2])]
          corner.forEach((a, k) => {
            const b = corner[(k + 1) % 3]
            if (a.z * b.z >= 0) return
            const p = a.clone().lerp(b, a.z / (a.z - b.z))
            if (within(p.x, p.y)) cuts++
          })
        }
        expect(cuts).toBe(0)
      }
  })
})
describe('Framing', () => {
  it('fits the whole bouquet into any window', () => {
    for (const d of [design(1), design(12), design(50), design(14, { wrap: 12 })])
      for (const aspect of [0.55, 1, 1.9]) {
        const { points } = outline(d),
          { height, distance } = frame(points, front, 28, aspect, 0.05),
          l = Math.hypot(...front),
          [y, z] = [front[1] / l, front[2] / l],
          half = Math.tan((14 * Math.PI) / 180)
        for (const [px, py, pz] of points) {
          const q = py - height,
            depth = distance - (q * y + pz * z)
          expect(Math.abs((q * z - pz * y) / depth)).toBeLessThan(half)
          expect(Math.abs(px / depth)).toBeLessThan(half * aspect)
        }
      }
  })
})
