// Sets the message on the greeting card: as large as it fits, and never past the edge of the card.
import { colors } from '../data/flowers.js'
export const SHEET = { wide: 1056, tall: 672, side: 92, edge: 72 }
const LARGE = 150,
  SMALL = 34,
  LEAD = 1.2
// Dark cards are written in cream, light ones in the wine red of the shop.
export function ink(color) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(colors[color].slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.18 ? '#fff4e2' : '#4a1524'
}
// Letters that belong together, such as the vowel signs of Nepali, must stay together.
const signs = (word) =>
  globalThis.Intl?.Segmenter
    ? Array.from(new Intl.Segmenter().segment(word), (s) => s.segment)
    : Array.from(word)
// Lines of the text at one size. Measure gives the width of a text at size one.
function wrap(text, room, measure) {
  const lines = []
  let split = false
  for (const row of text.split('\n')) {
    let line = ''
    for (const word of row.split(/\s+/).filter(Boolean)) {
      const next = line ? line + ' ' + word : word
      if (measure(next) <= room) {
        line = next
        continue
      }
      if (line) lines.push(line)
      line = word
      if (measure(word) <= room) continue
      // A single word wider than the card.
      split = true
      line = ''
      for (const sign of signs(word))
        if (line && measure(line + sign) > room) {
          lines.push(line)
          line = sign
        } else line += sign
    }
    lines.push(line)
  }
  return { lines, split }
}
// Under holds the shares of the card, from the left and from the top, that are covered.
export function letter(text, measure, [left, top] = [0, 0]) {
  const wide = SHEET.wide * (1 - left) - 2 * SHEET.side,
    tall = SHEET.tall * (1 - top) - 2 * SHEET.edge,
    clean = text.trim().replace(/\n{3,}/g, '\n\n')
  for (let size = LARGE; ; size = Math.max(SMALL, size * 0.94)) {
    const { lines, split } = wrap(clean, wide / size, measure),
      least = size === SMALL
    if (!least && (split || lines.length * size * LEAD > tall)) continue
    const most = Math.floor(tall / (size * LEAD))
    if (lines.length > most) lines.splice(most - 1, Infinity, lines[most - 1] + ' …')
    const lead = size * LEAD,
      x = (SHEET.wide * (1 + left)) / 2,
      y = (SHEET.tall * (1 + top) - (lines.length - 1) * lead) / 2
    return { size, lead, lines, at: lines.map((_, i) => [x, y + i * lead]) }
  }
}
