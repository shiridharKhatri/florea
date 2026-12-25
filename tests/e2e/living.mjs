// 3D sections stay ready once they have been built, and bouquets move and come to rest.
import { launch } from './browser.mjs'
import assert from 'node:assert/strict'
const { browser, page, goto, errors } = await launch()
const pause = (t) => page.waitForTimeout(t)
const show = async (target, wait) => {
  await page.evaluate((s) => document.querySelector(s).scrollIntoView(), target)
  const start = Date.now()
  await page.locator(target + ' .preview.ready canvas').waitFor({ timeout: wait })
  return Date.now() - start
}
const picture = () =>
  page.evaluate(() => document.querySelector('.preview.ready canvas').toDataURL('image/webp', 0.9))
// Waits until two pictures taken a moment apart are the same.
const still = async () => {
  let last = await picture()
  for (let i = 0; i < 40; i++) {
    await pause(350)
    const next = await picture()
    if (next === last) return next
    last = next
  }
  throw new Error('the bouquet never came to rest')
}
const brush = async () => {
  const r = await page.locator('.preview canvas').boundingBox()
  const y = r.y + r.height * 0.32
  await page.mouse.move(r.x + r.width * 0.25, y)
  await page.mouse.move(r.x + r.width * 0.75, y, { steps: 12 })
  await pause(60)
}
try {
  await goto('/')
  const first = await show('.assemble', 16000)
  await show('.macroStory', 16000)
  // Leaving a section used to end its 3D view for good.
  const later = []
  for (const target of ['.assemble', '.macroStory', '.assemble', '.macroStory']) {
    later.push(await show(target, 1500))
    await pause(250)
  }
  assert.equal(await page.locator('.retry').count(), 0)
  assert.equal(await page.locator('.macroStory .loading').count(), 0)
  console.log('First 3D section after', first, 'ms, return visits after', later.join(', '), 'ms')
  await goto('/bouquets/quiet-devotion/')
  await page.getByText('3D preview').click()
  await page.locator('.preview.ready canvas').waitFor({ timeout: 16000 })
  const rest = await still()
  await brush()
  assert.notEqual(await picture(), rest, 'a passing pointer must move the blooms')
  await still()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await page.getByText('3D preview').click()
  await page.locator('.preview.ready canvas').waitFor({ timeout: 16000 })
  const calm = await still()
  await brush()
  assert.equal(await picture(), calm, 'reduced motion must keep the bouquet still')
  assert.deepEqual(errors, [])
  console.log('Bouquet moved, came to rest, and stayed still for reduced motion')
} finally {
  await browser.close()
}
