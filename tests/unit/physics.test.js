import { readFileSync } from 'node:fs'
import { describe, it, expect, beforeAll } from 'vitest'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { bouquets, recipe } from '../../src/data/bouquets.js'
import { flowers } from '../../src/data/flowers.js'
import { blank, compose, stem } from '../../src/engine/design.js'
import { bend, NODES, Sway, TOP } from '../../src/engine/physics.js'
import { leaves } from '../../src/engine/stems.js'
import {
  CARD,
  fit,
  mount,
  rings,
  room,
  side,
  tag,
  wall,
  wrapping,
} from '../../src/engine/wrapping.js'
import { hang, loosen } from '../../src/three/ribbon.js'
const design = (n, more = {}) =>
  compose({
    ...blank(),
    ...more,
    stems: Array.from({ length: n }, (_, i) => stem(flowers[(i * 7) % flowers.length], i)),
  })
const cloth = {}
beforeAll(async () => {
  for (let k = 1; k <= 8; k++) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
      file = readFileSync('public/models/ribbons/' + k + '.glb')
    const { scene } = await loader.parseAsync(
      file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
      '',
    )
    cloth[k] = scene.getObjectByName('Bow').geometry
  }
})
function build(d, ribbon) {
  const sim = new Sway(),
    m = mount(d)
  sim.arrange(d)
  sim.grow(leaves(d).map(({ stem, shade }) => ({ stem, shade, fx: 0.8, fz: 0.6 })))
  const mesh = new T.Mesh(cloth[ribbon])
  return { sim, m, bow: ribbon && loosen(mesh, cloth[ribbon], sim, m, wall(d, m), d.card) }
}
// Outer radius of the real paper below the tie, by angle and height.
function skirt(d) {
  const { position: p, index } = wrapping(d),
    map = new Map(),
    key = (a, y) => Math.round(a * 60) + ',' + Math.round(y * 400)
  for (let i = 0; i < index.length; i += 3) {
    const q = [0, 1, 2].map((k) => index[i + k] * 3)
    if (Math.max(...q.map((k) => p[k + 1])) > 0 || q.some((k) => p[k + 2] < 0)) continue
    for (let u = 0; u <= 1; u += 0.125)
      for (let v = 0; u + v <= 1; v += 0.125) {
        const [x, y, z] = [0, 1, 2].map(
          (c) => p[q[0] + c] * (1 - u - v) + p[q[1] + c] * u + p[q[2] + c] * v,
        )
        const k = key(Math.atan2(z, x), y)
        map.set(k, Math.max(map.get(k) || 0, Math.hypot(x, z)))
      }
  }
  return (x, y, z) => map.get(key(Math.atan2(z, x), y)) || 0
}
// Far rougher than a hand can manage: full speed reversals, knocks, page jerks and a gale.
function shake(sim, look, frames = 90) {
  sim.wake(1)
  for (let f = 0; f < frames; f++) {
    const s = Math.floor(f / 9) % 2 ? 1 : -1
    sim.spin(5 * s * (f % 27 < 14 ? 1 : 0), 9 * s, 3 * s)
    if (f % 10 === 0) sim.lift(0.5 * s)
    if (f % 15 === 0) sim.push({ px: 0, py: 0.22, pz: 0 }, 1.2, 0.3)
    if (f % 20 === 0) sim.flick(0.6 * s)
    sim.step(1 / 60)
    if (f % 6 === 5) look(sim)
  }
}
const settle = (sim) => {
  let t = 0
  sim.spin(0, 0, 0)
  while (sim.step(1 / 60) && t < 30) t += 1 / 60
  return t
}
describe('Moving bouquet', () => {
  it('swings when it is turned and comes back to rest', () => {
    for (const p of bouquets) {
      const d = recipe(p),
        { sim } = build(d, d.ribbon)
      let most = 0,
        tail = 0
      sim.spin(0, 4, 0)
      for (let f = 0; f < 30; f++) {
        sim.step(1 / 60)
        most = Math.max(most, ...sim.list.map((h) => Math.hypot(h.dx, h.dz)))
        for (const t of sim.tails) tail = Math.max(tail, Math.abs(t.d[NODES * 3]))
      }
      expect(most, p.id).toBeGreaterThan(0.002)
      if (d.ribbon) expect(tail, p.id).toBeGreaterThan(d.wrap === 10 && d.card ? 0.001 : 0.008)
      expect(settle(sim), p.id).toBeLessThan(12)
      for (const h of sim.list) expect(Math.hypot(h.dx, h.dz), p.id).toBeLessThan(0.0006)
    }
  })
  it('does not depend on the refresh rate', () => {
    const at = [30, 60, 120].map((rate) => {
      const { sim } = build(recipe(bouquets[1]), 1)
      sim.spin(0, 4, 0)
      for (let f = 0; f < rate / 2; f++) sim.step(1 / rate)
      return sim.list[3].x
    })
    expect(Math.abs(at[0] - at[1])).toBeLessThan(0.0006)
    expect(Math.abs(at[2] - at[1])).toBeLessThan(0.0006)
  })
  it('stays still for reduced motion', () => {
    const sim = new Sway({ still: true })
    sim.arrange(recipe(bouquets[1]))
    shake(sim, () => {}, 20)
    expect(sim.awake).toBe(false)
    for (const h of sim.list) expect([h.dx, h.dy, h.dz, h.tx, h.tz]).toEqual([0, 0, 0, 0, 0])
  })
  it('never pushes a bloom through the paper', () => {
    const all = bouquets.map(recipe).filter((d) => d.wrap > 0 && d.wrap < 8)
    for (const n of [1, 7, 20, 50]) all.push(design(n, { wrap: 1 }), design(n, { wrap: 7 }))
    for (const d of all) {
      const { sim } = build(d, 0),
        f = fit(d)
      const blooms = d.stems.map((s) => ({
        at: new T.Vector3(...s.position),
        s,
        points: rings(s, 12).map((q) => ({ q, inside: room(d, f, q.x, q.y, q.z) !== null })),
      }))
      const turn = new T.Quaternion(),
        p = new T.Vector3()
      let worst = -1,
        edge = 0
      shake(sim, () => {
        for (const { at, s, points } of blooms) {
          const h = sim.heads.get(s.id)
          turn.setFromEuler(new T.Euler(h.tx, 0, h.tz))
          for (const { q, inside } of points) {
            p.copy(q).sub(at).applyQuaternion(turn).add(at)
            // Undo the lean the paper shares with the bloom, then measure against the sheet.
            const x = p.x + h.dx - sim.bx * bend(q.y / TOP),
              z = p.z + h.dz - sim.bz * bend(q.y / TOP)
            const space = room(d, f, x, p.y, z)
            if (space === null) continue
            if (inside) worst = Math.max(worst, 0.0016 - space)
            // Petals already hanging over the low front rim may brush its edge. The height used here
            // is the most the paper can reach, so the real overlap is smaller.
            else edge = Math.max(edge, -space)
          }
        }
      })
      expect(worst, d.name + ' ' + d.stems.length).toBeLessThan(0)
      expect(edge, d.name + ' ' + d.stems.length).toBeLessThan(0.006)
    }
  })
  it.each([1, 2, 3, 4, 5, 6, 7, 8])(
    'keeps ribbon %i in front of the paper and the vase, and off the card',
    (ribbon) => {
      for (const wrap of [1, 5, 8, 9, 10, 11, 12])
        for (const n of [1, 12, 50]) {
          const d = design(n, { wrap, card: true, ribbon }),
            { sim, m, bow } = build(d, ribbon),
            note = tag(d),
            hung = new Set([...bow.parts.tails[0].at, ...bow.parts.tails[1].at]),
            index = bow.g.index.array,
            faces = [],
            foot = wrap < 8 && skirt(d),
            place = new T.Matrix4().compose(
              new T.Vector3(0, m.y, m.front),
              new T.Quaternion().setFromEuler(new T.Euler(m.tilt || 0, 0, 0)),
              new T.Vector3().setScalar(m.bow),
            ),
            at = []
          for (let i = 0; i < index.length; i += 3)
            if (hung.has(index[i])) faces.push([index[i], index[i + 1], index[i + 2]])
          // How deep the cloth is inside the vase, and how often it cuts through the card.
          const measure = () => {
            const { out, turn } = sim.swing(),
              card = new T.Matrix4()
                .makeRotationFromEuler(
                  new T.Euler(-note.lean + out, note.turn + turn, -0.05, 'YXZ'),
                )
                .setPosition(...note.position)
                .invert()
            let sunk = 0,
              cuts = 0
            hang(bow, sim)
            for (const i of hung) {
              const v = (at[i] ??= new T.Vector3())
              v.fromBufferAttribute(bow.g.attributes.position, i).applyMatrix4(place)
              const r = wrap === 9 ? v.z : Math.hypot(v.x, v.z)
              if (wrap > 7) sunk = Math.max(sunk, side(wrap, v.y) * m.width - r)
              else if (v.z > 0) sunk = Math.max(sunk, foot(v.x, v.y, v.z) - r)
              v.applyMatrix4(card)
            }
            for (const f of faces)
              for (let k = 0; k < 3; k++) {
                const a = at[f[k]],
                  b = at[f[(k + 1) % 3]]
                if (a.z * b.z >= 0) continue
                const t = a.z / (a.z - b.z),
                  x = a.x + (b.x - a.x) * t,
                  y = a.y + (b.y - a.y) * t
                if (x > 0 && x < CARD.wide && y > 0 && y < CARD.tall) cuts++
              }
            return { sunk, cuts }
          }
          const rest = measure(),
            name = ['ribbon', ribbon, 'wrap', wrap, 'stems', n].join(' ')
          expect(rest.cuts, name).toBe(0)
          shake(sim, () => {
            const now = measure()
            expect(now.sunk, name).toBeLessThan(rest.sunk + 0.0025)
            expect(now.cuts, name).toBe(0)
          })
        }
    },
  )
  it('lets a moved stem travel from its old place', () => {
    const d = design(6),
      sim = new Sway()
    sim.arrange(d)
    const [first, ...others] = d.stems,
      [x, y, z] = first.position
    sim.arrange({ ...d, stems: [{ ...first, position: [x + 0.03, y, z] }, ...others] })
    sim.settle()
    const h = sim.heads.get(first.id)
    expect(x + 0.03 + h.dx).toBeCloseTo(x, 3)
    settle(sim)
    expect(h.dx).toBeCloseTo(0, 3)
  })
})
