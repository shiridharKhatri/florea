// Finds the knot, loops and tails in a ribbon model and moves them with the physics.
import * as T from 'three'
import { behind, drawn, NODES } from '../engine/physics.js'
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const FINE = 32
const known = new WeakMap()
// The model is one mesh, but every strip of ribbon in it is a separate connected piece.
function pieces(g) {
  if (known.has(g)) return known.get(g)
  const p = g.attributes.position,
    index = g.index.array,
    root = Int32Array.from({ length: p.count }, (_, i) => i)
  const find = (i) => {
    while (root[i] !== i) i = root[i] = root[root[i]]
    return i
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = find(index[i])
    root[find(index[i + 1])] = a
    root[find(index[i + 2])] = a
  }
  const list = new Map()
  for (let i = 0; i < p.count; i++) {
    const id = find(i)
    if (!list.has(id)) list.set(id, { at: [], low: Infinity, x: 0, far: 0 })
    const c = list.get(id)
    c.at.push(i)
    c.low = Math.min(c.low, p.getY(i))
    c.far = Math.max(c.far, Math.abs(p.getX(i)))
    c.x += p.getX(i)
  }
  const tails = [[], []],
    loops = [[], []]
  for (const c of list.values()) {
    const side = c.x > 0 ? 1 : 0
    if (c.low < -0.05) tails[side].push(...c.at)
    else if (c.far > 0.03) loops[side].push(...c.at)
  }
  const out = {
    loops: loops.map((at) => ({
      at: Uint32Array.from(at),
      far: at.reduce((m, i) => Math.max(m, Math.abs(p.getX(i))), 0.01),
    })),
    tails: tails.map((at, side) => {
      const long = -at.reduce((m, i) => Math.min(m, p.getY(i)), -0.02),
        sum = Array.from({ length: NODES + 1 }, () => [0, 0, 0])
      for (const i of at) {
        const n = sum[Math.round(clamp(-p.getY(i) / long) * NODES)]
        n[0] += p.getX(i)
        n[1] += p.getZ(i)
        n[2]++
      }
      return {
        at: Uint32Array.from(at),
        // Place of every point along the tail, from the knot to the tip.
        along: Float32Array.from(at, (i) => clamp(-p.getY(i) / long)),
        long,
        hand: side ? 1 : -1,
        x: sum.map((n) => n[0] / (n[2] || 1)),
        z: sum.map((n) => n[1] / (n[2] || 1)),
      }
    }),
  }
  known.set(g, out)
  return out
}
// Gives one bow its own copy of the cloth and hands its tails to the physics.
export function loosen(mesh, own, sim, fit, wall, card) {
  const parts = pieces(own),
    g = own.clone(),
    copy = (name) => {
      const a = own.attributes[name],
        list = new Float32Array(a.count * 3)
      for (let i = 0; i < a.count; i++) list.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3)
      return list
    }
  const rest = { p: copy('position'), n: copy('normal') }
  for (const [name, k] of [
    ['position', 'p'],
    ['normal', 'n'],
  ]) {
    const a = new T.BufferAttribute(rest[k].slice(), 3)
    a.setUsage(T.DynamicDrawUsage)
    g.setAttribute(name, a)
  }
  mesh.geometry = g
  // It moves, so the box measured from the resting shape would hide it too early.
  mesh.frustumCulled = false
  const bow = { g, rest, parts, table: new Float32Array(3 * (FINE + 1)), at: -1 }
  if (parts.tails.some((t) => !t.at.length)) return bow
  const knot = { y: fit.y, z: fit.front, scale: fit.bow, tilt: fit.tilt, wall }
  const tails = parts.tails.map((t) => {
    // The foot of a large bouquet flares out past the bow, so its tails lie over the paper.
    const own = {
        long: t.long,
        hand: t.hand,
        x: t.x,
        y: t.x.map((_, n) => (-t.long * n) / NODES),
        z: [...t.z],
        // Room in front: the card leans there on paper and stands beside the tails on the ceramic.
        ahead: !card ? 0.03 : fit.tilt ? 0.001 : fit.wide ? 0.03 : 0.006,
      },
      lift = new Float64Array(3 * (NODES + 1))
    for (let pass = 0; pass < 3; pass++)
      for (let n = 1; n <= NODES; n++) {
        const i = n * 3
        lift[i + 2] = Math.max(lift[i - 1] * 0.8, behind(knot, own, n) + 0.001 - t.z[n], 0)
        lift[i + 1] = lift[i - 2] + drawn(t.long, 0, lift[i + 2] - lift[i - 1])
        own.y[n] = (-t.long * n) / NODES + lift[i + 1]
        own.z[n] = t.z[n] + lift[i + 2]
      }
    if (lift.some(Boolean)) {
      drape(t, lift, bow.table, rest, rest.p, rest.n)
    }
    return own
  })
  sim.tie(knot, tails)
  return bow
}
// Moves the cloth of one tail along with its rope. The light has to follow, or satin looks painted.
function drape(t, d, table, from, P, N) {
  // A smooth curve through the rope's points, so the cloth never shows corners.
  for (let j = 0; j <= FINE; j++) {
    const s = (j / FINE) * NODES,
      i = Math.min(NODES - 1, Math.floor(s)),
      k = s - i
    for (let c = 0; c < 3; c++) {
      const b = d[i * 3 + c],
        e = d[i * 3 + 3 + c],
        a = i ? d[i * 3 - 3 + c] : 0,
        f = i < NODES - 1 ? d[i * 3 + 6 + c] : 2 * e - b
      table[j * 3 + c] =
        b + 0.5 * k * (e - a + k * (2 * a - 5 * b + 4 * e - f + k * (3 * (b - e) + f - a)))
    }
  }
  t.at.forEach((i, m) => {
    const o = i * 3,
      s = t.along[m] * FINE,
      j = Math.min(FINE - 1, Math.floor(s)),
      k = s - j,
      q = j * 3
    let dot = 0,
      grow = 0
    for (let c = 0; c < 3; c++) {
      const a = table[q + c],
        b = table[q + 3 + c],
        slope = (-(b - a) * FINE) / t.long
      P[o + c] = from.p[o + c] + a + (b - a) * k
      N[o + c] = from.n[o + c]
      dot += slope * N[o + c]
      if (c === 1) grow = slope
    }
    N[o + 1] -= dot / (1 + grow)
  })
}
export function hang(bow, sim) {
  if (bow.at === sim.now) return
  bow.at = sim.now
  const { rest, parts, table, g } = bow,
    P = g.attributes.position.array,
    N = g.attributes.normal.array
  parts.tails.forEach((t, side) => {
    if (sim.tails[side]) drape(t, sim.tails[side].d, table, rest, P, N)
  })
  parts.loops.forEach((l, side) => {
    const turn = sim.flap(side) * (side ? 1 : -1)
    for (const i of l.at) {
      const o = i * 3,
        x = rest.p[o],
        y = rest.p[o + 1],
        w = Math.min(1, Math.abs(x) / l.far),
        a = turn * w * (2 - w) * 0.9,
        c = Math.cos(a),
        s = Math.sin(a)
      P[o] = x * c - y * s
      P[o + 1] = x * s + y * c
      N[o] = rest.n[o] * c - rest.n[o + 1] * s
      N[o + 1] = rest.n[o] * s + rest.n[o + 1] * c
    }
  })
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true
}
