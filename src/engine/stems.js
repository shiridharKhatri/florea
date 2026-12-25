// Stem curves and foliage along them, shared by the live scene and the Blender studio.
import * as T from 'three'
import { byId } from '../data/flowers.js'
import { golden, random } from './placement.js'
const up = new T.Vector3(0, 1, 0)
export const FOOT = -0.158
// Boxes and baskets hold foam, so their stems are cut short.
export const floor = (wrap) =>
  ({ 8: -0.03, 9: -0.03, 12: -0.03, 10: -0.13, 11: -0.13 })[wrap] ?? FOOT
// Height of each vessel's rim. Leaves below it would sit in water or foam, so they are stripped.
export const rims = { 8: 0.16, 9: 0.15, 10: 0.1, 11: 0.1, 12: 0.15 }
// Spin a head about its own stem first, then lean it. Order matters or the lean lands at random.
export function pose(s) {
  return new T.Euler(
    s.rotation[0] + (s.variation - 1) * 0.05,
    s.rotation[1] + s.variation * 0.44,
    s.rotation[2],
    'XZY',
  )
}
export const axis = (s) => up.clone().applyEuler(pose(s))
export const bundle = (n) => 0.0034 * Math.sqrt(Math.max(1, n)) + 0.0025
export function stemCurve(s, index, foot0 = FOOT) {
  const top = new T.Vector3(...s.position),
    r = 0.0034 * Math.sqrt(index),
    a = index * golden,
    tie = new T.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r),
    l = tie.distanceTo(top),
    out = axis(s),
    rise = new T.Vector3(top.x * 0.62, l, top.z * 0.62).normalize()
  const path = new T.CurvePath(),
    foot = tie.clone().addScaledVector(rise, (foot0 + (index % 4) * 0.004) / rise.y)
  path.add(new T.LineCurve3(foot, tie))
  path.add(
    new T.CubicBezierCurve3(
      tie,
      tie.clone().addScaledVector(rise, l * 0.42),
      top.clone().addScaledVector(out, -l * 0.3),
      top,
    ),
  )
  return path
}
export function stemPoints(s, index, n = 14, foot = FOOT) {
  const [low, high] = stemCurve(s, index, foot).curves
  return [low.getPoint(0), low.getPoint(0.5), ...high.getPoints(n)]
}
const thick = {
  sunflower: 0.0034,
  'calla-lily': 0.0036,
  hydrangea: 0.003,
  peony: 0.0027,
  lotus: 0.003,
  tulip: 0.0027,
}
const thin = { Filler: 0.0012, Foliage: 0.0016 }
export const girth = (s) => thick[s.flower] || thin[byId[s.flower].category] || 0.0021
const bare = ['tulip', 'calla-lily', 'babys-breath', 'waxflower', 'lavender', 'iris', 'orchid']
// Scroll position at which a stem joins the assembly. The one in the lead is there from the start.
export function arrival(index, flower, lead) {
  if (lead) return -0.07
  return ['Foliage', 'Filler'].includes(byId[flower].category)
    ? 0.305 + (index % 5) * 0.014
    : 0.2 + (index % 7) * 0.012
}
// Two leaves low on the stem and a loose collar under the bloom, which fills the gaps between heads.
export function leaves(d) {
  const list = []
  d.stems.forEach((s, i) => {
    const f = byId[s.flower]
    if (f.category === 'Foliage') return
    const high = stemCurve(s, i).curves[1],
      blade = bare.includes(s.flower),
      spots = blade ? [0.5] : [0.44, 0.6, 0.77, 0.84, 0.9]
    spots.forEach((t, j) => {
      const p = high.getPoint(t),
        along = high.getTangent(t),
        turn = i * golden + j * 2.4 + random(i * 5 + j),
        side = new T.Vector3(Math.cos(turn), 0, Math.sin(turn)).projectOnPlane(along).normalize(),
        open = blade ? 0.5 : 0.62 + 0.14 * j + 0.2 * random(i + j * 9),
        dir = along.clone().multiplyScalar(Math.cos(open)).addScaledVector(side, Math.sin(open)),
        face = along.clone().projectOnPlane(dir).normalize(),
        size = (blade ? 1.35 : 0.8 + 0.3 * random(i * 3 + j)) * Math.min(1.12, 0.62 + f.radius * 8)
      const basis = new T.Matrix4().makeBasis(new T.Vector3().crossVectors(dir, face), dir, face)
      const tip = p.clone().addScaledVector(dir, 0.062 * size)
      if (Math.min(p.y, tip.y) < (rims[d.wrap] || -1)) return
      list.push({
        matrix: new T.Matrix4().compose(
          p,
          new T.Quaternion().setFromRotationMatrix(basis),
          new T.Vector3(size * (blade ? 0.62 : 1), size, size),
        ),
        tip,
        stem: i,
        shade: random(i * 11 + j),
      })
    })
  })
  return list
}
const profile = (t) =>
  Math.pow(Math.sin(Math.PI * Math.min(1, 0.03 + 0.97 * Math.pow(t, 0.82))), 0.85)
// One serrated blade, 7 cm long, arching away from its face.
export function leafGeometry(nu = 8, nv = 16) {
  const pos = [],
    uv = [],
    index = []
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const s = (i / nu) * 2 - 1,
        t = j / nv,
        w = 0.0175 * profile(t) * (1 - 0.05 * (j % 2) * (Math.abs(s) > 0.99 ? 1 : 0)),
        x = s * w
      pos.push(
        x,
        t * 0.068,
        0.32 * Math.abs(x) - 0.012 * t * t + 0.0012 * Math.sin(t * 17 + s * 2) * Math.abs(s),
      )
      uv.push((s + 1) / 2, 1 - t)
      const k = j * (nu + 1) + i
      if (i && j) index.push(k - nu - 2, k - nu - 1, k, k, k - 1, k - nu - 2)
    }
  return { position: pos, uv, index }
}
