// The scroll story of the home page: the paper has to come round the flowers without passing through.
import { it, expect } from 'vitest'
import { bouquets, recipe } from '../../src/data/bouquets.js'
import { compose } from '../../src/engine/design.js'
import { leaves, stemPoints } from '../../src/engine/stems.js'
import { lay, rings, unroll, wrapping } from '../../src/engine/wrapping.js'
const scene = () => {
  const d = recipe(bouquets[4])
  ;[d.stems[0], d.stems[1]] = [d.stems[1], d.stems[0]]
  return compose(d)
}
// Everything inside, as points.
const inside = (d) => [
  ...d.stems.flatMap((s, i) => [...stemPoints(s, i, 24), ...rings(s, 12)]),
  ...leaves(d).map((l) => l.tip),
]
const ROW = 0.006
// Largest distance, in metres, that any point lies on the outer side of the sheet beside it.
function crossing(cut, points, at) {
  const n = cut.angle.length,
    out = new Float32Array(n * 3),
    to = new Float32Array(n * 3),
    facing = new Float32Array(n * 3),
    rows = new Map(),
    top = {},
    ends = [Math.min(...cut.angle) + 0.12, Math.max(...cut.angle) - 0.12]
  for (let k = 0; k < n; k++) {
    const [x, y, z] = cut.position.slice(k * 3, k * 3 + 3),
      r = Math.hypot(x, z),
      a = Math.round(cut.angle[k] * 12)
    out[k * 3] = x / r
    out[k * 3 + 2] = z / r
    top[a] = Math.max(top[a] ?? -1, y)
  }
  unroll(cut, out, at, to, facing)
  for (let k = 0; k < n; k++) {
    const row = Math.round((to[k * 3 + 1] + at.y) / ROW)
    if (!rows.has(row)) rows.set(row, [])
    rows.get(row).push(k)
  }
  let worst = 0
  for (const { x, y, z } of points) {
    let near = 0.02 ** 2,
      b = -1
    for (const step of [-1, 0, 1])
      for (const k of rows.get(Math.round(y / ROW) + step) || []) {
        const e = (to[k * 3] + at.x - x) ** 2 + (to[k * 3 + 2] + at.z - z) ** 2
        if (e < near) [near, b] = [e, k]
      }
    // Beyond the rim or the two side edges there is nothing to pass through.
    if (b < 0 || cut.angle[b] < ends[0] || cut.angle[b] > ends[1]) continue
    if (y - at.y > top[Math.round(cut.angle[b] * 12)] - 0.012) continue
    worst = Math.max(
      worst,
      (x - to[b * 3] - at.x) * facing[b * 3] + (z - to[b * 3 + 2] - at.z) * facing[b * 3 + 2],
    )
  }
  return worst
}
for (const wrap of [1, 2, 5, 7])
  it('paper ' + wrap + ' folds round the flowers and never through them', () => {
    const d = { ...scene(), wrap },
      cut = wrapping(d, 0.6),
      points = inside(d)
    for (let p = 0.475; p <= 0.74; p += 0.005) {
      const by = crossing(cut, points, lay(p))
      expect(by, `metres through the paper at ${p.toFixed(3)}`).toBeLessThan(0.0015)
    }
  })
it('the paper check notices a sheet that is pushed straight through the stems', () => {
  const d = scene(),
    shut = { ...lay(1), z: -0.05 }
  expect(crossing(wrapping(d, 0.6), inside(d), shut)).toBeGreaterThan(0.005)
})
it('the paper ends exactly in its finished shape', () => {
  const cut = wrapping(scene(), 0.6),
    at = lay(0.75),
    to = new Float32Array(cut.position.length)
  expect(Math.hypot(at.x, at.y, at.z)).toBeLessThan(1e-9)
  unroll(cut, to.slice(), at, to, to.slice())
  expect(Math.max(...cut.position.map((v, i) => Math.abs(v - to[i])))).toBeLessThan(1e-6)
})
