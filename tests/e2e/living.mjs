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
// One turn of the wheel with the pointer on a 3D view. The page has to glide the whole way: a view
// that keeps the wheel stops the page, and one that turns the smoothing off makes it jump.
const glide = async (target) => {
  const r = await page.locator(target + ' .preview.ready canvas').boundingBox()
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2)
  await pause(900)
  const from = await page.evaluate(() => {
    window.trail = [scrollY]
    const note = () => (trail.push(scrollY), requestAnimationFrame(note))
    requestAnimationFrame(note)
    return scrollY
  })
  await page.mouse.wheel(0, 240)
  await pause(1300)
  const trail = await page.evaluate(() => window.trail),
    jump = Math.max(...trail.slice(1).map((y, i) => y - trail[i]))
  assert.ok(Math.abs(trail.at(-1) - from - 240) < 3, target + ' keeps the wheel from the page')
  assert.ok(jump < 130, target + ' makes the page jump ' + jump + ' pixels')
  return Math.round(jump)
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
  const steps = [await glide('.macroStory')]
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await page.getByText('View in 3D').click()
  await page.locator('.portrait .preview.ready canvas').waitFor({ timeout: 16000 })
  steps.push(await glide('.portrait'))
  console.log('Wheel over 3D glides, largest step', steps.join(' and '), 'pixels')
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
