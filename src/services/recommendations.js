import { flowers, occasions } from '../data/flowers.js'
import { styles } from '../data/options.js'
import { compose, blank, stem } from '../engine/design.js'
import { price } from './pricing.js'
import { InventoryService } from './local.js'
export function recommend(
  { recipient = '', occasion, budget, color, mood, density, avoid = [] },
  settings = {},
) {
  const pool = flowers.filter(
    (f) => !avoid.includes(f.id) && InventoryService.available(f, settings) > 0,
  )
  const offset = recipient.length + Math.max(0, occasions.indexOf(occasion))
  const moodColors =
    {
      Tender: ['Blush', 'Cream', 'Peach'],
      Joyful: ['Gold', 'Coral', 'Rose'],
      Dramatic: ['Wine', 'Red', 'Violet'],
      Calm: ['White', 'Blue', 'Lilac'],
    }[mood] || []
  return ['A soft hello', 'Garden notes', 'The generous heart']
    .map((name, k) => {
      const style = styles[[density === 'Minimal' ? 4 : 1, 8, mood === 'Dramatic' ? 7 : 0][k]]
      let d = {
        ...blank(),
        name,
        seed: 17 + k + offset,
        style,
        wrap: [7, 2, 1][k],
        wrapColor: ['Ivory', 'Beige', 'Blush'][k],
      }
      const ranked = pool
        .map((f, i) => ({
          f,
          score:
            (f.options.includes(color) ? 8 : 0) +
            (f.options.some((c) => moodColors.includes(c)) ? 3 : 0) +
            (f.occasion.includes(occasion) ? 2 : 0) +
            (f.category === 'Focal' ? 2 : 0) +
            Math.sin((i + offset) * 7 + k * 2) * 3,
        }))
        .sort((a, b) => b.score - a.score)
        .map((x) => x.f)
      const focus = ranked.filter((f) => ['Focal', 'Secondary'].includes(f.category)),
        light = ranked.filter((f) => ['Filler', 'Foliage'].includes(f.category))
      for (let n = 0; n < (density === 'Minimal' ? 5 + k : 16 + k * 3); n++) {
        const order =
          n % 4 === 3
            ? [...light, ...ranked]
            : [focus[(k + (n % 3)) % focus.length], ...ranked].filter(Boolean)
        const next = order
          .map((f) =>
            stem(
              f,
              n,
              f.options.find((c) => c === color) ||
                f.options.find((c) => moodColors.includes(c)) ||
                f.color,
            ),
          )
          .filter(
            (s) =>
              d.stems.filter((t) => t.flower === s.flower).length <
              InventoryService.available(
                pool.find((f) => f.id === s.flower),
                settings,
              ),
          )
          .find((s) => price(compose({ ...d, stems: [...d.stems, s] }), settings).total <= budget)
        if (!next) break
        d = compose({ ...d, stems: [...d.stems, next] })
      }
      return d
    })
    .filter((d) => d.stems.length)
}
export const RecommendationService = { recommend }
