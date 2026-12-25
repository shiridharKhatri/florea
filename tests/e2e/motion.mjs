import { launch } from './browser.mjs'
import assert from 'node:assert/strict'
import { flowers } from '../../src/data/flowers.js'
import { blank, compose, stem, encode } from '../../src/engine/design.js'
const { browser, page, size, goto, shot, errors } = await launch()
const pause = (t) => page.waitForTimeout(t)
const button = (name) => page.getByRole('button', { name, exact: true })
try {
  await page.addInitScript(() => {
    window.vitals = { cls: 0 }
    for (const type of ['largest-contentful-paint', 'layout-shift', 'paint'])
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (e.entryType === 'layout-shift') {
            if (!e.hadRecentInput) window.vitals.cls += e.value
          } else window.vitals[e.name || e.entryType] = e.startTime
        }
      }).observe({ type, buffered: true })
  })
  await goto('/')
  await pause(1100)
  console.log('Local timings', await page.evaluate(() => window.vitals))
  await button('View in 3D').click()
  await pause(2500)
  await shot('live-hero')
  await button('View portrait').click()
  for (const [target, p] of [
    ['assemble', 0.12],
    ['assemble', 0.49],
    ['assemble', 0.96],
    ['assemble', 0.22],
    ['macroStory', 0.46],
  ]) {
    await page.evaluate(
      ([selector, f]) => {
        const el = document.querySelector('.' + selector)
        window.scrollTo(0, el.offsetTop + f * (el.offsetHeight - innerHeight))
      },
      [target, p],
    )
    await pause(1100)
    await shot(target + Math.round(p * 100))
    console.log(target, p, await page.locator('.pin h2').first().innerText())
  }
  // The animations load late. Reloading or going back must still return to the same place.
  const finale = () =>
    page.evaluate(() => document.querySelector('.finale').getBoundingClientRect().top)
  await page.evaluate(() => document.querySelector('.finale').scrollIntoView())
  await pause(1100)
  await page.reload()
  await pause(1800)
  assert.ok(Math.abs(await finale()) < 30, 'reload lost the place')
  await page.getByRole('link', { name: 'Ask the virtual florist' }).click()
  await page.waitForURL('**/virtual-florist/')
  await pause(500)
  await page.goBack()
  await pause(1800)
  assert.ok(Math.abs(await finale()) < 30, 'going back lost the place')
  // Turning a tablet from wide to narrow must bring the pinned rail back into view.
  await size(850, 1100)
  await pause(700)
  await page.evaluate(() => document.querySelector('.featured').scrollIntoView())
  await pause(700)
  assert.equal(
    await page.evaluate(
      () => new DOMMatrix(getComputedStyle(document.querySelector('.rail')).transform).e,
    ),
    0,
  )
  await size(390, 844)
  await goto('/')
  await button('Menu').click()
  await page.getByRole('dialog').getByRole('link', { name: 'Create a bouquet' }).click()
  await page.waitForURL('**/builder/')
  await button('Add Peony').click()
  await button('Add Garden rose').click()
  await button('Wrap').click()
  await pause(1300)
  await shot('touch-wrap')
  await button('Flowers').click()
  await button('Reset bouquet').click()
  await size(1024, 768)
  for (const n of [5, 20, 50]) {
    const d = compose({
      ...blank(),
      stems: Array.from({ length: n }, (_, i) => stem(flowers[[0, 4, 1, 14, 25][i % 5]], i)),
    })
    await goto('/builder/#design=' + encode(d))
    await page.reload()
    await page.locator('canvas').waitFor({ timeout: 16000 })
    await pause(2900)
    await shot('large' + n)
    console.log('size', n, await page.locator('.count').innerText())
    assert.equal(await page.locator('.retry').count(), 0)
  }
  await page.route('**/models/flowers/sunflower*.glb', (r) => r.fulfill({ status: 404, body: '' }))
  const broken = compose({ ...blank(), stems: [stem(flowers[5], 1)] })
  await goto('/shop/')
  await goto('/builder/#design=' + encode(broken))
  await page.locator('.retry').waitFor()
  await button('Add to bag').click()
  await page.getByRole('dialog').waitFor()
  console.log(
    'Missing-model fallback preserved shopping. Console errors including intentional missing asset:',
    errors.length,
  )
} finally {
  await browser.close()
}
