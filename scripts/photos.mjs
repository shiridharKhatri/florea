// Turns the studio renders into web images: a full picture and a smaller one for cards.
import fs from 'node:fs/promises'
import sharp from 'sharp'
import { flowers } from '../src/data/flowers.js'
import { bouquets } from '../src/data/bouquets.js'
import { cover } from '../src/data/cover.js'
const shots = [
  ...flowers.map((p) => [p.id, 440, p.category === 'Foliage' ? 0.62 : 0.56]),
  ...bouquets.map((p) => [p.id, 680, 0.46]),
]
// A close view of the flowers: a square cut around the middle of the blooms.
async function close(input, part, tall) {
  const { data, info } = await input
      .clone()
      .extractChannel(3)
      .raw()
      .toBuffer({ resolveWithObject: true }),
    side = Math.round(info.width * part)
  let sum = 0,
    x = 0,
    top = info.height
  for (let j = 0; j < info.height * 0.5; j += 4)
    for (let i = 0; i < info.width; i += 4)
      if (data[j * info.width + i] > 200) {
        sum++
        x += i
        top = Math.min(top, j)
      }
  const within = (v, max) => Math.round(Math.max(0, Math.min(max, v)))
  return input.clone().extract({
    left: within(x / sum - side / 2, info.width - side),
    top: within(top + info.height * tall, info.height - side),
    width: side,
    height: side,
  })
}
await Promise.all(
  shots.map(async ([id, card, part]) => {
    const input = sharp('blender/' + id + '.png')
    await input
      .clone()
      .resize(card)
      .webp({ quality: 84, alphaQuality: 90, effort: 5 })
      .toFile('public/thumbnails/' + id + '.webp')
    await input
      .clone()
      .webp({ quality: 86, alphaQuality: 92, effort: 5 })
      .toFile('public/images/' + id + '.webp')
    const near = await close(input, part, card > 500 ? 0.1 : -0.02)
    await near
      .webp({ quality: 88, alphaQuality: 92, effort: 5 })
      .toFile('public/images/' + id + '-detail.webp')
  }),
)
await fs.mkdir('public/thumbnails/heads', { recursive: true })
await Promise.all(
  flowers.map(({ id }) =>
    sharp('blender/heads/' + id + '.png')
      .resize(240)
      .webp({ quality: 82, alphaQuality: 88, effort: 5 })
      .toFile('public/thumbnails/heads/' + id + '.webp'),
  ),
)
// The opening picture is the largest thing on the home page, so every screen gets its own size.
await Promise.all([
  ...cover.avif.map((w) =>
    sharp('public/images/portrait.webp')
      .resize(w)
      .avif({ quality: w > 1200 ? 58 : 54, effort: 6, chromaSubsampling: '4:4:4' })
      .toFile(`public/images/portrait-${w}.avif`),
  ),
  ...cover.webp.map((w) =>
    sharp('public/images/portrait.webp')
      .resize(w)
      .webp({ quality: 76, alphaQuality: 80, effort: 6, smartSubsample: true })
      .toFile(`public/images/portrait-${w}.webp`),
  ),
])
console.log(shots.length, 'photographs prepared')
