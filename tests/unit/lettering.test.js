// The message on the greeting card has to fit the card, whatever is written.
import { describe, it, expect } from 'vitest'
import { ink, letter, SHEET } from '../../src/engine/lettering.js'
import { blank, decode, encode, valid } from '../../src/engine/design.js'
import { cards } from '../../src/data/options.js'
// Every sign half as wide as it is tall, close to the real typeface but on the wide side.
const measure = (text) => Array.from(text).length * 0.5,
  wide = SHEET.wide - 2 * SHEET.side,
  tall = SHEET.tall - 2 * SHEET.edge
const inside = ({ size, lines, lead }) => {
  for (const line of lines) expect(measure(line) * size).toBeLessThanOrEqual(wide * 1.08)
  expect(lines.length * lead).toBeLessThanOrEqual(tall)
}
describe('greeting card', () => {
  it('writes a short message large and a long one smaller', () => {
    const short = letter('For you', measure),
      long = letter('Every day of this year may bring flowers. '.repeat(5), measure)
    inside(short)
    inside(long)
    expect(short.lines).toEqual(['For you'])
    expect(short.size).toBeGreaterThan(long.size * 1.5)
  })
  it('keeps every word of the longest message the forms accept', () => {
    const text = 'With all my love to you '.repeat(10).trim(),
      set = letter(text, measure)
    inside(set)
    expect(text.length).toBeGreaterThan(235)
    expect(set.lines.join(' ')).toBe(text)
  })
  it('stays out from under the ribbon on a container', () => {
    const { size, lines, lead, at } = letter('For Aama, with all my love.', measure, [0.17, 0.2])
    for (const line of lines)
      expect(at[0][0] - (measure(line) * size) / 2).toBeGreaterThan(0.17 * SHEET.wide)
    expect(at[0][1] - lead / 2).toBeGreaterThan(0.2 * SHEET.tall)
    expect(at.at(-1)[1] + lead / 2).toBeLessThan(SHEET.tall)
  })
  it('keeps chosen line breaks and never leaves the card', () => {
    expect(letter('Dear Sita,\nhappy birthday', measure).lines[0]).toBe('Dear Sita,')
    inside(letter('a\n'.repeat(120), measure))
    inside(letter('w'.repeat(240), measure))
  })
  it('breaks a long Nepali word only between whole signs', () => {
    const word = 'शुभकामना'.repeat(12),
      { lines } = letter(word, measure)
    expect(lines.join('')).toBe(word)
    for (const line of lines) expect(line).not.toMatch(/^\p{M}/u)
  })
  it('changes the ink on a dark card', () => {
    expect(ink('Burgundy')).not.toBe(ink('White'))
  })
  it('saves the card colour and still opens designs from before it existed', () => {
    const d = { ...blank(), card: 'For you', cardColor: 'Sage' }
    expect(decode(encode(d)).cardColor).toBe('Sage')
    const { cardColor, ...old } = d
    expect(cards).toContain(cardColor)
    expect(valid(old)).toBeTruthy()
    expect(valid({ ...d, cardColor: 'Neon' })).toBeFalsy()
  })
})
