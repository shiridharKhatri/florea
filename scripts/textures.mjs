// Tileless botanical and paper maps. Channel layout: R veins or print, G mottling, B unused.
import sharp from 'sharp'
import fs from 'node:fs'
fs.mkdirSync('public/textures', { recursive: true })
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = smooth(0, 1, x - i),
    v = smooth(0, 1, y - j)
  return (
    (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) +
    (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
  )
}
const fbm = (x, y, n = 4) => {
  let s = 0,
    a = 0.5
  for (let i = 0; i < n; i++) {
    s += a * noise(x, y)
    x = x * 2.03 + 17
    y = y * 2.03 + 9
    a /= 2
  }
  return s
}
const ridge = (x, k) => Math.pow(1 - Math.abs(Math.sin(Math.PI * x)), k)
// Veins fan out from the claw and divide twice before they reach the margin.
function petal(u, v) {
  const wob = 0.035 * (fbm(u * 3, v * 5) - 0.5),
    x = 0.5 + (u - 0.5) * (1 - 0.13 * v) + wob
  const a = ridge(x * 11, 9),
    b = ridge(x * 22 + 0.25, 8) * smooth(0.18, 0.5, v),
    c = ridge(x * 44 + 0.1, 5) * smooth(0.45, 0.8, v)
  const vein = clamp((a * 0.8 + b * 0.6 + c * 0.38) * (1 - 0.35 * v))
  const mottle = fbm(u * 9, v * 9, 5)
  return [vein, mottle, 0.52 - vein * 0.3 + (fbm(u * 60, v * 46, 2) - 0.5) * 0.24]
}
function leaf(u, v) {
  const d = Math.abs(u - 0.5) * 2,
    side = u < 0.5 ? 0 : 0.37
  const mid = Math.exp(-Math.pow(d / 0.032, 2)) * (1.05 - v * 0.55)
  const q = (v - 0.42 * d + 0.1 * d * d) * 9 + side
  const lat = ridge(q, 15) * (1 - 0.6 * d) * smooth(0.0, 0.05, d)
  const net = ridge(q * 3.1 + fbm(u * 18, v * 18) * 1.5, 6) * 0.22
  const vein = clamp(mid + lat * 0.62 + net)
  const mottle = fbm(u * 7, v * 9, 5)
  const pillow = Math.abs(Math.sin(Math.PI * q)) * 0.3
  return [vein, mottle, 0.4 + pillow - mid * 0.4 + (fbm(u * 70, v * 70, 2) - 0.5) * 0.16]
}
function crumple(u, v) {
  let h = 0
  for (const [f, a, s] of [
    [5, 0.55, 3],
    [11, 0.28, 8],
    [23, 0.12, 14],
  ]) {
    const n = noise(u * f + s, v * f + s) - noise(u * f + s * 2.7 + 0.4 * v, v * f - s)
    h += a * Math.abs(n)
  }
  const fibre = fbm(u * 150, v * 24, 2)
  return [fibre, fbm(u * 6, v * 6, 5), 0.4 + h * 0.55 + (fibre - 0.5) * 0.09]
}
function linen(u, v) {
  const n = 90,
    warp = Math.abs(Math.sin(Math.PI * u * n)),
    weft = Math.abs(Math.sin(Math.PI * v * n)),
    over = (Math.floor(u * n) + Math.floor(v * n)) % 2
  const slub = fbm(u * n, v * 5, 2) * 0.35 + fbm(u * 5, v * n, 2) * 0.35
  const h = (over ? warp : weft) * (0.65 + slub)
  return [clamp(1 - h), slub, h * 0.7]
}
async function save(name, fn, size, strength) {
  const height = new Float32Array(size * size),
    rgb = Buffer.alloc(size * size * 3),
    nor = Buffer.alloc(size * size * 3)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const [r, g, h] = fn((x + 0.5) / size, 1 - (y + 0.5) / size),
        k = y * size + x
      height[k] = h
      rgb[k * 3] = clamp(r) * 255
      rgb[k * 3 + 1] = clamp(g) * 255
      rgb[k * 3 + 2] = clamp(h) * 255
    }
  const at = (x, y) => height[clamp(y, 0, size - 1) * size + clamp(x, 0, size - 1)]
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength,
        dy = (at(x, y + 1) - at(x, y - 1)) * strength,
        l = Math.hypot(dx, dy, 1),
        k = (y * size + x) * 3
      nor[k] = 127.5 + (127.5 * dx) / l
      nor[k + 1] = 127.5 + (127.5 * dy) / l
      nor[k + 2] = 127.5 + 127.5 / l
    }
  const raw = { raw: { width: size, height: size, channels: 3 } }
  await sharp(rgb, raw).webp({ quality: 86 }).toFile(`public/textures/${name}.webp`)
  await sharp(nor, raw).webp({ quality: 92 }).toFile(`public/textures/${name}-normal.webp`)
}
// An invented flower-market sheet. Set in real sentences so close views stay honest.
async function newsprint() {
  const size = 1024,
    copy =
      'Early roses reached the market before sunrise. Growers in the valley expect a long season after gentle rain. Florists asked for garden stems, wild grasses and anything with a scent. Keep the water clean and the vase away from fruit. '
  const columns = [],
    words = copy.split(' ')
  let w = 0
  const heads = [
    'The Flower Gazette',
    'Peonies open early',
    'A good week for tulips',
    'Notes from the bench',
  ]
  for (let c = 0; c < 4; c++) {
    let y = c < 1 ? 150 : 150
    columns.push(
      `<text x="${26 + c * 250}" y="${y}" font-family="Georgia" font-weight="700" font-size="24">${heads[c]}</text>`,
    )
    for (y += 26; y < 1010; y += 15.5) {
      let line = ''
      while (line.length < 33) line += words[w++ % words.length] + ' '
      if (y > 480 + c * 60 && y < 640 + c * 60 && c % 2) continue
      columns.push(
        `<text x="${26 + c * 250}" y="${y}" font-family="Georgia" font-size="12.4" textLength="226" lengthAdjust="spacingAndGlyphs">${line.trim()}</text>`,
      )
    }
    if (c % 2)
      columns.push(
        `<rect x="${26 + c * 250}" y="${484 + c * 60}" width="226" height="146" fill="#777"/><circle cx="${139 + c * 250}" cy="${557 + c * 60}" r="52" fill="#bbb"/>`,
      )
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="100%" height="100%" fill="#fff"/><g fill="#3a3734"><text x="512" y="92" text-anchor="middle" font-family="Georgia" font-weight="700" font-size="76">${heads[0]}</text><rect x="26" y="108" width="972" height="2"/>${columns.join('')}</g></svg>`
  await sharp(Buffer.from(svg)).webp({ quality: 84 }).toFile('public/textures/newsprint.webp')
}
await Promise.all([
  save('petal', petal, 512, 2.4),
  save('leaf', leaf, 512, 3.4),
  save('paper', crumple, 512, 3.2),
  save('linen', linen, 512, 1.5),
  newsprint(),
])
