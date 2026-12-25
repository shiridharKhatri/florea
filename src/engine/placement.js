import { byId } from '../data/flowers.js'
export const golden = Math.PI * (3 - Math.sqrt(5))
export const TIE_TO_CROWN = 0.27
const CANDIDATES = 149
export function random(seed) {
  let x = Math.sin(seed * 78.233) * 43758.5453
  return x - Math.floor(x)
}
export function overlap(a, b) {
  const [x, y, z] = a.position,
    [u, v, w] = b.position
  return Math.max(0, a.radius + b.radius - Math.hypot(x - u, y - v, z - w))
}
// Heads sit on a shallow dome. Leaves start lower so their tips finish level with the blooms.
function height(d, style, role, wobble) {
  const wild = ['Wildflower', 'Garden style'].includes(style),
    drop = Math.min(0.12, 1.75 * d * d * (style === 'Minimal' ? 0.5 : 1))
  return (
    TIE_TO_CROWN -
    drop +
    (role === 'Foliage' ? -0.05 : role === 'Filler' ? -0.004 : 0) +
    wobble * (wild ? 0.07 : style === 'Romantic' ? 0.036 : 0.016) +
    (style === 'Luxury' ? 0.018 : 0)
  )
}
function lean(x, z, style) {
  if (style === 'Asymmetrical') return x * 0.42
  if (style === 'Cascading') return -Math.max(0, z) * 0.6
  return 0
}
// Stems can only bend so far at the tie, so no head may sink towards the level of the ribbon.
function rise(x, z, style, role, wobble) {
  const d = Math.hypot(x, z),
    y = height(d, style, role, wobble) + lean(x, z, style),
    least = d * (style === 'Cascading' ? 0.38 : 0.52)
  return y > least ? y : least + (y - least) * 0.12
}
// Candidate j for the stem at this index. Blooms spiral outward, foliage is tucked under their edge.
export function target(index, j, radius, seed, style, role, edge = 0) {
  const ring = style === 'Classic round' || style === 'Luxury',
    n = Math.ceil((Math.sqrt(12 * index + 9) - 3) / 6)
  let a =
      seed * 0.69 +
      (ring && n ? (2 * Math.PI * (index - 1 - 3 * n * (n - 1))) / (6 * n) : index * golden) +
      j * golden,
    d = (ring ? n * 1.7 : Math.sqrt(index) * 0.92) * 0.042
  if (j) d = Math.sqrt(((j * 61) % CANDIDATES) / CANDIDATES) * (0.05 + 0.044 * Math.sqrt(index))
  if (role === 'Foliage') {
    a = seed + j * golden
    d = Math.max(0.03, edge * 0.7 + 0.024 * random(j + index))
  }
  const x = Math.cos(a) * d * (style === 'Korean' ? 1.24 : 1),
    z = Math.sin(a) * d * (style === 'Korean' ? 0.62 : 1),
    y = rise(x, z, style, role, random(seed + index * 77 + j) - 0.5)
  return [x || 0, y, z || 0]
}
const packing = { Foliage: 0.5, Filler: 0.55 }
// Closed cups stand taller than they are wide and cannot fold into their neighbours.
const upright = { tulip: 1.3, 'calla-lily': 1, iris: 0.9, hydrangea: 0.86 }
// Blooms must not run into each other. Sprays and leaves are open, so they may slip between.
function weight(a, b) {
  if (a.role === 'Foliage' && b.role === 'Foliage') return 2.4
  if (a.role === 'Foliage' || b.role === 'Foliage') return 0.12
  return a.role === 'Filler' || b.role === 'Filler' ? 1.1 : 2
}
export function facing(x, z, role, seed = 0) {
  const pull = role === 'Foliage' ? 4.6 : 3.9,
    ax = x * pull + (random(seed + 3) - 0.5) * 0.16,
    az = z * pull + (role === 'Foliage' ? 0 : 0.17) + (random(seed + 5) - 0.5) * 0.16,
    l = Math.hypot(ax, 1, az)
  return [Math.atan2(az, 1), random(seed) * 6.28, -Math.asin(ax / l) || 0]
}
export function arrange(design) {
  const placed = [],
    { style, seed } = design
  const nodes = design.stems.map((s, index) => {
    const f = byId[s.flower]
    return {
      ...s,
      index,
      role: f.category,
      radius:
        f.radius *
        (s.scale || 1) *
        (upright[f.id] || packing[f.category] || 0.76) *
        (s.stage === 'Bud' ? 0.66 : 1),
    }
  })
  for (const node of nodes.filter((s) => s.manual)) placed.push(node)
  for (const node of nodes.filter((s) => !s.manual)) {
    const { index, radius, role } = node
    const edge = Math.max(
      0,
      ...placed
        .filter((p) => p.role !== 'Foliage')
        .map((p) => Math.hypot(p.position[0], p.position[2]) + p.radius * 0.45),
    )
    let best = Infinity
    for (let j = 0; j < (index ? CANDIDATES : 1); j++) {
      const position = target(index, j, radius, seed, style, role, edge),
        probe = { position, radius }
      let cost =
        j * 0.000005 +
        (role === 'Foliage'
          ? Math.max(0, position[2]) * 0.05
          : Math.hypot(position[0], position[2]) * 0.34)
      for (const old of placed)
        cost +=
          overlap(probe, old) * weight(node, old) +
          (node.color === old.color
            ? 0.000009 /
              Math.max(
                0.04,
                Math.hypot(position[0] - old.position[0], position[2] - old.position[2]),
              )
            : 0)
      if (cost < best) {
        node.position = position
        best = cost
      }
    }
    // Relax only the newcomer. Older stems retain their exact coordinates.
    if (role !== 'Foliage')
      for (let turn = 0; turn < 22; turn++)
        for (const old of placed) {
          if (old.role === 'Foliage') continue
          const depth =
            overlap(node, old) * (node.role === 'Filler' || old.role === 'Filler' ? 0.35 : 1) -
            0.009
          if (depth > 1e-5) {
            const [x, , z] = node.position,
              dx = x - old.position[0],
              dz = z - old.position[2],
              a = Math.atan2(dz, dx) || golden * index,
              nx = x + Math.cos(a) * depth * 0.8,
              nz = z + Math.sin(a) * depth * 0.8
            node.position = [nx, rise(nx, nz, style, role, random(seed + index * 77) - 0.5), nz]
          }
        }
    const [x, , z] = node.position
    node.rotation = facing(x, z, role, seed + index * 8)
    placed.push(node)
  }
  return nodes.map(({ index, radius, role, ...s }) => s)
}
export function dimensions({ stems, wrap }) {
  const span = Math.max(
    0.075,
    ...stems.map((s) => Math.hypot(s.position[0], s.position[2]) + byId[s.flower].radius * s.scale),
  )
  const width = Math.max(0.48, span * 4.6 + 0.04)
  return {
    span,
    width: wrap === 10 || wrap === 11 ? width * 1.58 : width,
    size:
      stems.length >= 25 || span > 0.27
        ? 'Grand'
        : stems.length >= 9 || span > 0.19
          ? 'Classic'
          : 'Petite',
  }
}
