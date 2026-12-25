import { byId } from '../data/flowers.js'
import { cards, finishes, styles, ribbons, wraps, accessories } from '../data/options.js'
import { arrange, random } from './placement.js'
export const uid = () =>
  globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2)
export function blank() {
  return {
    version: 1,
    id: uid(),
    name: 'My bouquet',
    seed: 17,
    style: styles[0],
    stems: [],
    wrap: 1,
    wrapColor: 'Blush',
    ribbon: 1,
    ribbonColor: 'Burgundy',
    extras: [],
    card: '',
    cardColor: cards[0],
    created: new Date().toISOString(),
  }
}
export const compose = (d) => ({ ...d, stems: arrange(d), updated: new Date().toISOString() })
export function stem(f, i, color = f.color) {
  return {
    id: uid(),
    flower: f.id,
    color,
    variation: i % 3,
    stage: 'Open',
    scale: 0.94 + random(i + 1) * 0.12,
  }
}
export const stages = ['Bud', 'Opening', 'Open']
export function valid(d) {
  const vec = (v, n) =>
    Array.isArray(v) && v.length === 3 && v.every((k) => Number.isFinite(k) && Math.abs(k) <= n)
  return (
    d?.version === 1 &&
    typeof d.id === 'string' &&
    typeof d.name === 'string' &&
    d.name.length <= 160 &&
    (!d.previewKey || typeof d.previewKey === 'string') &&
    styles.includes(d.style) &&
    Number.isSafeInteger(d.seed) &&
    Number.isInteger(d.wrap) &&
    wraps[d.wrap] &&
    Number.isInteger(d.ribbon) &&
    ribbons[d.ribbon] &&
    [d.wrapColor, d.ribbonColor].every((c) => finishes.includes(c)) &&
    typeof d.card === 'string' &&
    d.card.length <= 240 &&
    // Designs saved before cards had a colour come without one.
    [undefined, ...cards].includes(d.cardColor) &&
    Array.isArray(d.extras) &&
    d.extras.length <= 10 &&
    new Set(d.extras).size === d.extras.length &&
    d.extras.every((x) => typeof x === 'string' && Object.hasOwn(accessories, x)) &&
    Array.isArray(d.stems) &&
    d.stems.length <= 50 &&
    new Set(d.stems.map((s) => s?.id)).size === d.stems.length &&
    d.stems.every(
      (s) =>
        typeof s?.id === 'string' &&
        byId[s.flower]?.options?.includes(s.color) &&
        stages.includes(s.stage) &&
        [0, 1, 2].includes(s.variation) &&
        Number.isFinite(s.scale) &&
        s.scale >= 0.6 &&
        s.scale <= 1.4 &&
        vec(s.position, 0.95) &&
        vec(s.rotation, 12),
    )
  )
}
export function encode(d) {
  return btoa(
    Array.from(new TextEncoder().encode(JSON.stringify(d)), (x) => String.fromCharCode(x)).join(''),
  )
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}
export function decode(s) {
  if (!s || s.length > 40000) throw Error('Invalid design link')
  const d = JSON.parse(
    new TextDecoder().decode(
      Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)),
    ),
  )
  if (!valid(d)) throw Error('This design is incomplete or from another version.')
  return d
}
export function groups(d) {
  const result = {}
  for (const s of d.stems) {
    let k = s.flower + s.color
    result[k] ??= { ...s, count: 0 }
    result[k].count++
  }
  return Object.values(result)
}
