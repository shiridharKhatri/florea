// How far back the camera stands so the whole bouquet, wrapping included, fills the frame.
import { byId } from '../data/flowers.js'
import { axis, bundle, FOOT } from './stems.js'
import { hem, mount, rings } from './wrapping.js'
// Points on the outline of the finished piece, and the height it stands at.
export function outline(d) {
  const points = [],
    base = { 8: -0.052, 9: -0.05, 12: -0.05, 10: -0.15, 11: -0.15 }[d.wrap] ?? FOOT - 0.02
  const ring = (y, r, n = 16) => {
    for (let i = 0; i < n; i++)
      points.push([Math.cos((i / n) * 2 * Math.PI) * r, y, Math.sin((i / n) * 2 * Math.PI) * r])
  }
  for (const s of d.stems) {
    for (const p of rings(s, 8)) points.push(p.toArray())
    if (byId[s.flower].category !== 'Foliage') continue
    // Leaf sprays are taller than they are wide.
    const r = byId[s.flower].radius * s.scale,
      a = axis(s)
    for (const [t, w] of [
      [0.6, 0.8],
      [2.3, 0.3],
    ])
      for (const [u, v] of [
        [w, 0],
        [-w, 0],
        [0, w],
        [0, -w],
      ])
        points.push([
          s.position[0] + a.x * r * t + u * r,
          s.position[1] + a.y * r * t,
          s.position[2] + a.z * r * t + v * r,
        ])
  }
  const m = mount(d),
    foot = d.wrap > 7 ? 0.115 * m.width : d.wrap ? bundle(d.stems.length) + 0.05 : 0.04
  ring(base, foot)
  if (d.wrap === 12)
    points.push([0, 0.41, 0], [0.09 * m.width, 0.33, 0], [-0.09 * m.width, 0.33, 0])
  if (d.wrap > 7) ring({ 8: 0.16, 9: 0.15, 12: 0.15 }[d.wrap] || 0.1, m.width * m.wide)
  else points.push(...hem(d))
  return { points, base, foot }
}
// Solves the target height and distance for one viewing direction.
export function frame(points, [dx, dy, dz], fov, aspect, pad = 0.06, fixed) {
  const l = Math.hypot(dx, dy, dz),
    [x, y, z] = [dx / l, dy / l, dz / l],
    flat = Math.hypot(x, z) || 1e-6,
    right = [z / flat, 0, -x / flat],
    up = [y * right[2], z * right[0] - x * right[2], -y * right[0]],
    half = Math.tan((fov * Math.PI) / 360) * (1 - pad * 2)
  let distance = 1,
    height = fixed ?? 0.08
  for (let k = 0; k < 24; k++) {
    let wide = 0,
      top = -Infinity,
      low = Infinity
    for (const p of points) {
      const q = [p[0], p[1] - height, p[2]],
        depth = distance - (q[0] * x + q[1] * y + q[2] * z)
      if (depth < 0.02) continue
      const v = (q[0] * up[0] + q[1] * up[1] + q[2] * up[2]) / depth
      wide = Math.max(wide, Math.abs(q[0] * right[0] + q[2] * right[2]) / depth)
      top = Math.max(top, v)
      low = Math.min(low, v)
    }
    if (fixed === undefined && up[1] > 0.2) height += (((top + low) / 2) * distance) / up[1]
    const tall = fixed === undefined ? (top - low) / 2 : Math.max(top, -low)
    distance = Math.max(0.2, distance * Math.max(tall, wide / aspect) * (1 / half))
  }
  return { height, distance }
}
