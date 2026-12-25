// The bouquet story on the home page: every step works, fits its screen and reaches the builder.
import { launch } from './browser.mjs'
import assert from 'node:assert/strict'
const { browser, page, size, goto, shot, errors } = await launch()
const pause = (t) => page.waitForTimeout(t),
  story = page.locator('.assemble'),
  button = (name) => story.getByRole('button', { name }),
  steps = ['Stems', 'Colours', 'Paper', 'Card']
const open = async () => {
  await goto('/')
  await page.evaluate(() => document.querySelector('.assemble').scrollIntoView())
  await story.locator('.preview.ready canvas').waitFor()
  await pause(500)
}
const picture = () =>
  page.evaluate(() => document.querySelector('.assemble canvas').toDataURL('image/webp', 0.8))
// Pixels that clearly differ between two pictures at a third of their size. At that size a camera
// that lands a hair away makes no difference, and a stray leaf still does.
const differs = (a, b) =>
  page.evaluate(
    async (urls) => {
      const [p, q] = await Promise.all(
        urls.map(async (url) => {
          const image = await createImageBitmap(await (await fetch(url)).blob()),
            w = Math.round(image.width / 3),
            h = Math.round(image.height / 3),
            g = new OffscreenCanvas(w, h).getContext('2d')
          g.imageSmoothingQuality = 'high'
          g.drawImage(image, 0, 0, w, h)
          return g.getImageData(0, 0, w, h).data
        }),
      )
      if (p.length !== q.length) return Infinity
      let n = 0
      for (let i = 0; i < p.length; i += 4)
        if (Math.max(...[0, 1, 2].map((k) => Math.abs(p[i + k] - q[i + k]))) > 60) n++
      return n
    },
    [a, b],
  )
// The page glides to a step. A click before it has arrived would send it somewhere else.
const step = async (name) => {
  await button(name).click()
  await story.locator(`[aria-current=step]:text-is("${name}")`).waitFor()
  await pause(1100)
}
const total = () => story.locator('output').innerText()
// No word may break, nothing may leave the screen or run into the bouquet's column.
const fits = () =>
  page.evaluate(() => {
    const faults = [],
      box = (el) => el.getBoundingClientRect(),
      pin = document.querySelector('.assemble .pin'),
      h2 = pin.querySelector('h2'),
      range = document.createRange(),
      text = h2.firstChild
    for (const { index, 0: word } of text.data.matchAll(/\S+/g)) {
      range.setStart(text, index)
      range.setEnd(text, index + word.length)
      if (range.getClientRects().length > 1) faults.push('broken word: ' + word)
    }
    range.selectNodeContents(h2)
    const words = range.getBoundingClientRect(),
      controls = box(pin.lastElementChild)
    if (document.documentElement.scrollWidth > innerWidth) faults.push('page scrolls sideways')
    for (const el of pin.querySelectorAll('h2, button, textarea, output, .action')) {
      if (el.closest('[inert]')) continue
      const b = box(el)
      if (b.top < 0 || b.bottom > innerHeight + 1 || b.left < 0 || b.right > innerWidth)
        faults.push('off screen: ' + (el.innerText || el.tagName))
    }
    // Side by side, the words end before the controls begin with room for a bouquet between.
    if (controls.left > words.right && controls.left - words.right < innerWidth * 0.3)
      faults.push('no room between the words and the controls')
    return faults
  })
try {
  for (const [w, h] of [
    [1720, 770],
    [1024, 768],
    [844, 390],
    [820, 1180],
    [390, 664],
    [360, 640],
  ]) {
    await size(w, h)
    await open()
    for (const name of steps) {
      await button(name).click()
      await story.locator(`[aria-current=step]:text-is("${name}")`).waitFor()
      await pause(350)
      assert.deepEqual(await fits(), [], `${w}x${h} ${name}`)
      if (name === 'Card') await shot('story' + w)
    }
    console.log('Every step fits', w, 'x', h)
  }
  await size(1440, 810)
  await open()
  await step('Stems')
  await pause(900)
  const rose = await picture()
  await button('Peony').click()
  await pause(900)
  assert.notEqual(await picture(), rose, 'the chosen stem must step forward')
  await step('Colours')
  await button('Wine and red').click()
  await step('Paper')
  await button('Linen').click()
  await button('Sage').click()
  assert.equal(await total(), 'NPR 5,020')
  await step('Card')
  await button('Velvet').click()
  await story.locator('textarea').fill('For you')
  await story
    .getByRole('group', { name: 'Card colour' })
    .getByRole('button', { name: 'Lavender' })
    .click()
  const price = await total()
  await button('Finish this bouquet').click()
  await page.waitForURL('**/builder/')
  await page.locator('.preview.ready canvas').waitFor()
  const draft = await page.evaluate(() => JSON.stringify(localStorage))
  for (const part of ['For you', 'Sage', 'Wine', 'Lavender']) assert.ok(draft.includes(part), part)
  assert.ok((await page.locator('body').innerText()).includes(price))
  console.log('The bouquet arrives in the builder at', price)
  // Without motion the same controls switch between finished pictures.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open()
  const seen = new Set([await picture()])
  for (const name of ['Classic rose', 'Colours', 'Paper', 'Card']) {
    await button(name).first().click()
    await pause(500)
    seen.add(await picture())
  }
  assert.ok(seen.size >= 4, 'every step needs its own picture without motion')
  // Nothing sways here, so any change in the picture comes from the control that was used.
  const changes = async (what, act) => {
    const before = await picture()
    await act()
    await pause(900)
    assert.equal((await picture()) !== before, what !== 'nothing', what + ' on the bouquet')
  }
  const text = story.locator('textarea'),
    paper = story.getByRole('group', { name: 'Card colour' })
  await text.fill('For')
  await pause(900)
  await changes('nothing', () => pause(300))
  await changes('more words', () => text.pressSequentially(' you, always'))
  await changes('the card colour', () => paper.getByRole('button', { name: 'Burgundy' }).click())
  await changes('the ribbon colour', () => button('Black').click())
  // Leaves that hang below the rim of a box must go when the paper is swapped for it. The same
  // design opened afresh shows how it should look.
  await button('Finish this bouquet').click()
  await page.waitForURL('**/builder/')
  await page.locator('.preview.ready canvas').waitFor()
  const view = async () => {
    await pause(1500)
    return page.evaluate(() => document.querySelector('.preview canvas').toDataURL('image/png'))
  }
  const wrapped = await view()
  await page.getByRole('button', { name: 'Wrap', exact: true }).click()
  await page
    .locator('select')
    .filter({ hasText: 'Ceramic vase' })
    .selectOption({ label: 'Round box' })
  const swapped = await view()
  assert.notEqual(swapped, wrapped, 'the box must replace the paper')
  await page.reload()
  await page.locator('.preview.ready canvas').waitFor()
  const stray = await differs(await view(), swapped)
  console.log('Changed wrap against a fresh one:', stray, 'pixels differ')
  assert.ok(stray < 12, 'a changed wrap must look the same as one opened afresh')
  assert.deepEqual(errors, [])
  console.log('Writing, card colour and ribbon colour all show on the bouquet')
  console.log('Works without motion')
} finally {
  await browser.close()
}
