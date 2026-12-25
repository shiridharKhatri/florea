// Paper is cut to fit the bouquet: on every side it leaves the tie at the angle needed to clear the
// blooms, leaves and stems there, then turns up to hug the widest of them, so nothing inside can
// break through the sheet and the sheet never swallows the flowers.
import * as T from 'three'
import { byId } from '../data/flowers.js'
import { shapes } from '../data/shapes.js'
import { dimensions, random } from './placement.js'
import { axis, bundle, leaves, stemPoints, FOOT, rims } from './stems.js'
const TAU = Math.PI * 2,
  N = 96,
  FRONT = Math.PI / 2,
  BACK = FRONT + Math.PI,
  UP = new T.Vector3(0, 1, 0)
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
// layers: [offset, rim lift, seam angle, tone]. folds: count and depth. skirt: length below the tie.
const kinds = {
  1: {
    layers: [
      [0, 0.03, 0.42, 0],
      [0.008, 0.004, -0.3, 1],
    ],
    folds: 13,
    depth: 0.0085,
    flare: 0.01,
    wave: 0.009,
    corner: 0.03,
  },
  2: {
    layers: [
      [0, 0.018, 0.34, 2],
      [0.0078, 0, -0.26, 1],
    ],
    folds: 9,
    depth: 0.0065,
    flare: 0.008,
    wave: 0.006,
    corner: 0.036,
  },
  3: {
    layers: [[0, 0.03, 0.3, 1]],
    folds: 16,
    depth: 0.007,
    flare: 0.013,
    wave: 0.014,
    corner: 0.04,
  },
  4: {
    layers: [
      [0, 0.026, 0.4, 0],
      [0.008, 0, -0.32, 1],
    ],
    folds: 10,
    depth: 0.0075,
    flare: 0.009,
    wave: 0.008,
    corner: 0.03,
  },
  5: {
    layers: [[0, 0.012, 0.3, 1]],
    folds: 11,
    depth: 0.0105,
    flare: 0.016,
    wave: 0.013,
    corner: 0.01,
    soft: true,
  },
  6: {
    layers: [
      [0, 0.02, 0.36, 2],
      [0.0078, 0, -0.28, 1],
    ],
    folds: 9,
    depth: 0.007,
    flare: 0.007,
    wave: 0.006,
    corner: 0.038,
  },
  7: {
    layers: [[0, 0.004, 0.2, 1]],
    folds: 5,
    depth: 0.003,
    flare: 0.004,
    wave: 0.002,
    corner: 0.02,
  },
}
// Rim height round the bouquet, before corners and ripples: low in front, high behind.
const rimAt = (edge, a) => edge - 0.036 + 0.072 * Math.pow((1 - Math.sin(a)) / 2, 1.6)
const peak = (kind, layer, a) =>
  kind.corner * Math.pow(Math.abs(Math.cos(a * 2 + 0.6 + layer * 1.1)), 5)
// Highest the paper can stand in one direction, folded corners included.
const roof = (kind, edge, a) =>
  rimAt(edge, a) +
  (kind
    ? Math.max(...kind.layers.map(([, lift], i) => lift + peak(kind, i, a))) + kind.wave / 2
    : 0.012)
// Rings of points that follow the measured outline of a bloom.
export function rings(s, n = 16) {
  const f = byId[s.flower],
    a = axis(s),
    R = f.radius * s.scale,
    u = new T.Vector3(1, 0, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(UP, a)),
    v = new T.Vector3().crossVectors(a, u),
    out = []
  for (const [h, w] of shapes[s.flower] || [])
    for (let j = 0; j < n; j++)
      out.push(
        new T.Vector3(...s.position)
          .addScaledVector(a, R * h)
          .addScaledVector(u, R * w * Math.cos((j * TAU) / n))
          .addScaledVector(v, R * w * Math.sin((j * TAU) / n)),
      )
  return out
}
// Smallest of two radii with a rounded corner. It is never below the smaller one.
const round = (a, b, k = 0.045) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) + (k / 4) * (1 - h * h)
}
const read = (list, a) => {
  const k = ((((a / TAU) % 1) + 1) % 1) * N,
    i = Math.floor(k),
    t = k - i
  return list[i % N] * (1 - t) + list[(i + 1) % N] * t
}
const shell = (f, a, y) => f.r0 + round(read(f.slope, a) * y, read(f.wide, a) + 0.05 * y)
export function fit(d) {
  let edge = 0,
    heads = 0
  for (const s of d.stems) {
    if (byId[s.flower].category === 'Foliage') continue
    const w = Math.hypot(s.position[0], s.position[2]) + 0.02
    edge += (s.position[1] + byId[s.flower].radius * s.scale * 0.2) * w
    heads += w
  }
  edge = heads ? edge / heads : 0.24
  const r0 = bundle(d.stems.length) + 0.0015,
    slope = new Float64Array(N),
    wide = new Float64Array(N),
    tail = new Float64Array(N).fill(0.16)
  const kind = kinds[d.wrap]
  const need = (x, y, z, r = 0.003) => {
    // Angular footprint of a ball seen from the axis, tested against the straight generator lines.
    const q = Math.hypot(x, z),
      a = Math.atan2(z, x)
    if (y > roof(kind, edge, a)) return
    for (let k = 0; k < N; k++) {
      let da = Math.atan2(Math.sin((k / N) * TAU - a), Math.cos((k / N) * TAU - a))
      // Points narrower than one step still count for the two nearest generator lines.
      if (Math.abs(da) < TAU / N) da = 0
      const off = q * Math.sin(da),
        along = q * Math.cos(da)
      if (Math.abs(off) > r || (along < 0 && q > r)) continue
      const reach = along + Math.sqrt(r * r - off * off)
      if (y > 0.02) {
        slope[k] = Math.max(slope[k], (reach - r0) / y)
        wide[k] = Math.max(wide[k], reach - r0)
      } else if (y < -0.02) tail[k] = Math.max(tail[k], (reach - r0) / -y)
    }
  }
  d.stems.forEach((s, i) => {
    const f = byId[s.flower],
      p = new T.Vector3(...s.position),
      a = axis(s),
      R = f.radius * s.scale
    for (const q of stemPoints(s, i)) need(q.x, q.y, q.z, 0.006)
    if (f.category === 'Foliage') {
      // Leaf sprays may spill over the rim, so only their lower half has to stay inside.
      for (const t of [-0.06, -0.03, 0, 0.03])
        need(...p.clone().addScaledVector(a, t).toArray(), R * 0.5)
    } else for (const q of rings(s)) need(q.x, q.y, q.z, 0.005)
  })
  for (const l of leaves(d)) need(l.tip.x, l.tip.y, l.tip.z, 0.004)
  // Widen first, then blur, so smoothing can never cut back inside the bouquet.
  const relax = (src, reach) => {
    const most = src.map((_, k) => {
      let m = 0
      for (let j = -reach; j <= reach; j++) m = Math.max(m, src[(k + j + N) % N])
      return m
    })
    return most.map((_, k) => {
      let sum = 0,
        w = 0
      for (let j = -reach; j <= reach; j++) {
        const g = 1 + Math.cos((Math.PI * j) / (reach + 1))
        sum += most[(k + j + N) % N] * g
        w += g
      }
      return sum / w
    })
  }
  const even = (list, share, reach, least) => {
    const mean = list.reduce((a, b) => a + b, 0) / N
    return relax(
      list.map((v) => Math.max(v, mean * share, least)),
      reach,
    )
  }
  return {
    r0,
    slope: even(slope, 0.82, 7, 0.3),
    wide: even(wide, 0.7, 6, 0.035),
    tail: relax(tail, 9),
    edge,
  }
}
export function wrapping(d, detail = 1) {
  const kind = kinds[d.wrap]
  if (!kind || !d.stems.length) return null
  const f = fit(d),
    turn = Math.round(192 * detail),
    nu = turn + Math.round(46 * detail),
    nv = Math.round(34 * detail),
    solo = d.stems.length < 4,
    tall = f.edge + 0.055,
    // Every layer is sampled at the same angles, so facets of two sheets can never cross.
    snap = (a) => (Math.round((a / TAU) * turn) / turn) * TAU
  const creases = Array.from({ length: kind.folds }, (_, i) => ({
    a: ((i + 0.75 * (random(i + 4) - 0.5)) / kind.folds) * TAU,
    w: 0.11 + 0.13 * random(i + 9),
    h: 0.45 + 0.55 * random(i + 21),
    s: random(i + 33) - 0.5,
  }))
  const crease = (a, t) => {
    let v = 0
    for (const c of creases) {
      const x = a - c.a - c.s * 0.2 * t,
        da = Math.atan2(Math.sin(x), Math.cos(x)),
        q = Math.abs(da) / (c.w * (0.65 + 0.9 * t))
      v = Math.max(v, c.h * (kind.soft ? Math.exp(-q * q) : Math.max(0, 1 - q)))
    }
    return v
  }
  const out = { position: [], angle: [], uv: [], color: [], index: [], groups: [] }
  kind.layers.forEach(([offset, lift, seam, tone], layer) => {
    const base = out.position.length / 3,
      first = out.index.length,
      begin = snap(FRONT + seam + Math.PI) - (nu / 2 / turn) * TAU
    for (let j = 0; j <= nv; j++) {
      // A denser band near the tie keeps the gathers crisp.
      const v = j / nv
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          a = begin + (i / turn) * TAU,
          end = Math.min(u, 1 - u)
        // Rim: low at the front so the blooms show, high behind, falling to the two crossed edges.
        const peaks = peak(kind, layer, a),
          rim =
            rimAt(f.edge, a) -
            (solo ? 0.012 : 0) +
            lift +
            peaks -
            // Each edge runs diagonally up from the tie, so the two cross like a shawl.
            (rimAt(f.edge, a) - 0.035) * Math.pow(1 - clamp(end / 0.21), 1.7) +
            kind.wave * 0.5 * Math.sin(a * 7 + layer * 2)
        const foot = FOOT - 0.012 - 0.012 * Math.cos(a * 3 + layer) - 0.006 * Math.sin(a * 5),
          y = v < 0.3 ? foot * (1 - v / 0.3) : rim * Math.pow((v - 0.3) / 0.7, 0.92)
        const t = y > 0 ? y / tall : y / foot,
          cone = y > 0 ? shell(f, a, y) - f.r0 : read(f.tail, a) * -y,
          pleat = crease(a, t) * kind.depth * (0.32 + 0.68 * smooth(0, 0.35, t)),
          spiral = 0.0034 * u,
          flare = y > 0 ? kind.flare * Math.pow(smooth(0.55, 1, t), 1.6) : 0.004 * t * t,
          wave = y > 0 ? kind.wave * 0.5 * (1 + Math.sin(a * 6 + 0.8)) * smooth(0.5, 1, t) : 0
        const r = f.r0 + offset * (0.62 + 0.38 * clamp(t)) + cone + pleat + spiral + flare + wave
        out.position.push(Math.cos(a) * r, y, Math.sin(a) * r)
        out.angle.push(a - BACK)
        out.uv.push((a * (f.r0 + read(f.slope, a) * 0.16)) / 0.3, y / 0.3)
        const deep = y > 0 ? smooth(0.0, 0.95, t) : 0.25 * t
        out.color.push(
          0.8 + 0.2 * clamp(pleat / kind.depth + 0.4) - 0.3 * Math.exp(-Math.abs(y) / 0.012),
          0.16 + 0.8 * deep,
          tone / 2,
        )
        const k = base + j * (nu + 1) + i
        if (i && j) out.index.push(k - nu - 2, k - 1, k, k, k - nu - 1, k - nu - 2)
      }
    }
    out.groups.push({ start: first, count: out.index.length - first, tone })
  })
  out.tie = f.r0 + 0.012
  out.fit = f
  return out
}
// How far the bouquet of the home page has turned at each point of the scroll.
export const turned = (p) => -0.55 + clamp((p - 0.42) / 0.25) * 0.85 - Math.max(0, p - 0.9) * 3
// How the sheet comes round that bouquet. It rises behind the flowers, slides in under them and
// closes one side after the other. It never passes through a stem on the way, and it curls as it
// comes closer, so it never grows much wider than the finished bouquet.
export function lay(p) {
  const t = clamp((p - 0.47) / 0.26),
    far = 0.44 * (1 - smooth(0.2, 0.57, t)),
    // The rim curls while it slides in. The waist fits closely, so it waits until it is in place.
    waist = 0.62 + 0.17 * smooth(0.58, 0.72, t),
    rim = 0.62 + 0.17 * smooth(0.34, 0.58, t),
    side = (a, b) => [waist, rim].map((curl) => curl + (1 - curl) * smooth(a, b, t))
  return {
    t,
    // Straight away from the viewer, whichever way the bouquet is turned.
    x: far * Math.sin(turned(p)),
    y: -0.74 * (1 - smooth(-0.04, 0.27, t)),
    z: -far * Math.cos(turned(p)),
    // The left side ends up underneath, so it goes first.
    left: side(0.6, 0.82),
    right: side(0.74, 1),
  }
}
// Bends the finished paper open. Each side unrolls about the middle of the back and keeps its
// length, the way a real sheet does. One is closed and smaller numbers are flatter.
export function unroll({ angle, position }, normal, { left, right }, to, facing) {
  for (let k = 0, i = 0; k < angle.length; k++, i += 3) {
    const phi = angle[k],
      [waist, rim] = phi < 0 ? left : right,
      s = waist + (rim - waist) * smooth(0.02, 0.13, position[i + 1]),
      x = position[i],
      z = position[i + 2],
      r = Math.hypot(x, z),
      theta = phi * s,
      c = Math.cos(theta - phi),
      q = Math.sin(theta - phi)
    to[i] = (r / s) * Math.sin(theta)
    to[i + 1] = position[i + 1]
    to[i + 2] = (r / s) * (1 - Math.cos(theta)) - r
    facing[i] = normal[i] * c - normal[i + 2] * q
    facing[i + 1] = normal[i + 1]
    facing[i + 2] = normal[i + 2] * c + normal[i] * q
  }
}
// Highest line of the paper, for framing the camera.
export function hem(d) {
  if (!kinds[d.wrap] || !d.stems.length) return []
  const f = fit(d)
  return Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * TAU,
      y = rimAt(f.edge, a) + 0.04,
      r = shell(f, a, y) + 0.022
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  })
}
// Largest amount any bloom or leaf sticks out through the sheet, in metres. Used by the tests.
export function breach(d) {
  const f = fit(d)
  let worst = -Infinity
  const check = (x, y, z) => {
    if (y < 0.02 || y > roof(kinds[d.wrap], f.edge, Math.atan2(z, x))) return
    worst = Math.max(worst, Math.hypot(x, z) - shell(f, Math.atan2(z, x), y))
  }
  d.stems.forEach((s, i) => stemPoints(s, i, 24).forEach((p) => check(p.x, p.y, p.z)))
  leaves(d).forEach((l) => check(l.tip.x, l.tip.y, l.tip.z))
  d.stems.forEach((s) => rings(s, 24).forEach((p) => check(p.x, p.y, p.z)))
  return worst
}
// Distance from a point to the paper around it, or null where there is no paper.
export function room(d, f, x, y, z) {
  const a = Math.atan2(z, x)
  if (y < 0.02 || y > roof(kinds[d.wrap], f.edge, a)) return null
  return shell(f, a, y) - Math.hypot(x, z)
}
// How far each bloom can move before it touches the paper.
export function slack(d) {
  if (!kinds[d.wrap] || !d.stems.length) return null
  const f = fit(d)
  return d.stems.map((s) => {
    let least = 0.03
    for (const p of rings(s, 12)) {
      least = Math.min(least, room(d, f, p.x, p.y, p.z) ?? least)
      // Petals that hang over the rim would meet its edge if they swung far.
      const over = p.y > 0.02 && (room(d, f, p.x, p.y - 0.015, p.z) ?? 1) < 0
      if (over) least = Math.min(least, 0.007)
    }
    return least
  })
}
// Where the ribbon sits on each container, and how wide the container must be to hold its stems.
const vessels = {
  8: { inner: 0.114, tie: 0.12, y: 0.082, least: 0.72, bow: 0.8 },
  9: { inner: 0.111, tie: 0, y: 0.082, front: 0.1165, least: 0.72, bow: 0.8 },
  // Tails drape over the shoulder of the vase.
  10: { inner: 0.041, tie: 0.0455, y: 0.076, front: 0.0475, tilt: -0.36, least: 1.05 },
  11: { inner: 0.052, tie: 0.0565, y: 0.046, least: 0.95 },
  12: { inner: 0.106, tie: 0.117, y: 0.082, least: 0.74, bow: 0.8 },
}
export function mount(d) {
  const v = vessels[d.wrap],
    { span } = d.stems.length ? dimensions(d) : { span: 0.1 },
    bow = clamp(0.62 + span * 2, 0.78, 1.25)
  if (!v) {
    const r = bundle(d.stems.length) + (d.wrap ? 0.0165 : 0.0004)
    return {
      width: 1,
      tie: r,
      y: d.wrap ? -0.005 : 0,
      front: r + 0.004,
      bow: d.wrap ? bow : bow * 0.92,
    }
  }
  const rim = rims[d.wrap]
  let reach = 0
  d.stems.forEach((s, i) => {
    for (const p of stemPoints(s, i, 20))
      if (p.y > 0 && p.y < rim + 0.004) reach = Math.max(reach, Math.hypot(p.x, p.z) + 0.007)
    if (byId[s.flower].category === 'Foliage') {
      const p = new T.Vector3(...s.position),
        a = axis(s)
      for (const t of [-0.05, -0.02, 0.01]) {
        const q = p.clone().addScaledVector(a, t)
        if (q.y < rim) reach = Math.max(reach, Math.hypot(q.x, q.z) + 0.02)
      }
    }
  })
  const width = Math.max(v.least, reach / v.inner)
  return {
    width,
    wide: Math.max(v.front || 0, v.tie),
    tie: v.tie * width,
    y: v.y,
    front: (v.front || v.tie) * width,
    bow: Math.min(bow, v.bow || 2),
    tilt: v.tilt || 0,
  }
}
// Outer outline of each container as [height, radius], measured from the exported models.
const sides = {
  8: [
    [-0.05, 0.12],
    [0.16, 0.12],
  ],
  9: [
    [-0.05, 0.116],
    [0.15, 0.116],
  ],
  10: [
    [-0.1, 0.078],
    [-0.06, 0.082],
    [-0.02, 0.082],
    [0, 0.076],
    [0.02, 0.067],
    [0.04, 0.058],
    [0.06, 0.051],
    [0.08, 0.046],
  ],
  11: [
    [-0.1, 0.06],
    [0, 0.057],
    [0.06, 0.056],
    [0.1, 0.064],
  ],
  12: [
    [-0.05, 0.097],
    [0.15, 0.1235],
  ],
}
export function side(wrap, y) {
  const list = sides[wrap],
    next = list.findIndex(([h]) => h >= y),
    k = next < 0 ? list.length - 1 : Math.max(1, next),
    [a, r] = list[k - 1],
    [b, q] = list[k]
  return r + (q - r) * clamp((y - a) / (b - a), 0, 1)
}
// Front of whatever the ribbon hangs against, as depth at a point (x, y): the flared foot of the
// paper with its folds, the wall of a container, or the bare stems.
export function wall(d, m = mount(d)) {
  if (sides[d.wrap])
    return (x, y) => {
      const r = side(d.wrap, y) * m.width
      return d.wrap === 9 ? r : Math.sqrt(Math.max(0, r * r - x * x))
    }
  const f = d.stems.length ? fit(d) : { r0: 0.004, tail: new Float64Array(N) },
    kind = kinds[d.wrap],
    layers = kind ? kind.layers.at(-1)[0] + 0.0034 : 0
  return (x, y) => {
    if (y > 0) return 0
    const t = Math.min(1, y / FOOT),
      folds = kind ? kind.depth * (0.32 + 0.68 * smooth(0, 0.35, t)) + 0.004 * t * t : 0
    let z = f.r0
    for (let i = 0; i < 3; i++) {
      const r = f.r0 + layers + folds - read(f.tail, Math.atan2(z, x)) * y
      z = Math.sqrt(Math.max(1e-6, r * r - x * x))
    }
    return z
  }
}
export const CARD = { wide: 0.088, tall: 0.056 }
// Shares of the card on a container that lie under a tail of the bow, from the left, and under a
// loop, from the top. Nothing is written there. Twine and the small knot have no wide loops.
const covered = {
    8: [0.17, 0.16],
    9: [0.17, 0.06],
    10: [0, 0],
    11: [0.25, 0.06],
    12: [0.17, 0.24],
  },
  thinTie = [4, 8]
// The greeting card hangs from the knot, where no ribbon passes through it. On paper it leans in
// front of the tails. On a container it lies along the wall behind them, or beside the bow on the
// ceramic vase, whose tails lie on the wall themselves.
export function tag(d, m = mount(d)) {
  if (!sides[d.wrap])
    return { position: [0.012, m.y - 0.075, m.front + 0.066], lean: 0.45, turn: 0.1 }
  const x = d.wrap === 10 ? 0.057 : 0.012,
    // The loops hang lowest on the narrow glass vase, which leaves room further down.
    y = m.y - (d.wrap === 11 ? 0.12 : 0.096)
  const wall = (h) => side(d.wrap, h) * m.width,
    lean = Math.atan((wall(y) - wall(y + CARD.tall)) / CARD.tall)
  let away = 0
  for (let i = 0; i <= 8; i++) {
    const up = (i / 8) * CARD.tall
    away = Math.max(away, wall(y + up * Math.cos(lean)) + up * Math.sin(lean))
  }
  away += 0.003
  // The box is flat in front. Round walls turn the card a little to the side.
  const turn = d.wrap === 9 ? 0 : 0.7 * Math.atan(CARD.wide / 2 / away),
    along = (x - away * Math.sin(turn)) / Math.cos(turn)
  return {
    position: [x, y, away * Math.cos(turn) - along * Math.sin(turn)],
    lean,
    turn,
    under: d.ribbon
      ? [covered[d.wrap][0], thinTie.includes(d.ribbon) ? 0 : covered[d.wrap][1]]
      : [0, 0],
  }
}
