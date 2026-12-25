import { launch } from './browser.mjs'
import assert from 'node:assert/strict'
const { page, browser, errors, size, goto, shot } = await launch()
const sizes = [
  [320, 568],
  [375, 667],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
  [844, 390],
]
try {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : original.call(this, kind, ...args)
    }
  })
  for (const path of [
    '/',
    '/builder/',
    '/shop/',
    '/bouquets/blushing-hour/',
    '/virtual-florist/',
    '/journal/',
    '/occasions/',
    '/about/',
    '/saved/',
    '/cart/',
    '/florist/',
    '/faq/',
    '/profile/',
  ]) {
    await goto(path)
    if (path === '/builder/') await page.getByText('Start with a garden rose').click()
    const slanted = await page.evaluate(() =>
      [...document.querySelectorAll('body *')]
        .filter((el) => el.innerText?.trim() || el.placeholder)
        .filter((el) => getComputedStyle(el).fontStyle !== 'normal')
        .map((el) => el.innerText || el.placeholder),
    )
    assert.deepEqual(slanted, [], 'italic text on ' + path)
    for (const [w, h] of sizes) {
      await size(w, h)
      await page.waitForTimeout(70)
      const metrics = await page.evaluate(() => {
        const pos = document.querySelector('.purchase .action')?.getBoundingClientRect()
        return [
          document.body.scrollWidth,
          document.body.clientWidth,
          pos?.bottom || 0,
          document.querySelector('main')?.innerText.length,
        ]
      })
      if (metrics[0] > w + 1 || metrics[2] > h + 1 || !metrics[3])
        console.log('Layout issue', path, w, metrics)
      if ([320, 390, 1280].includes(w) || ['/', '/builder/'].includes(path))
        await shot((path.replaceAll('/', '') || 'home') + w)
    }
    console.log('Checked', path)
  }
  console.log('errors', errors.length)
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
