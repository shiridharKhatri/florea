import { launch } from './browser.mjs'
import assert from 'node:assert/strict'
const { page, browser, errors, goto, shot, size } = await launch()
const button = (name) => page.getByRole('button', { name, exact: true })
const text = (s) => page.getByText(s, { exact: true })
const pause = (ms) => page.waitForTimeout(ms)
const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('florea1:shop')))
const visual = async () => {
  await page.waitForSelector('canvas')
  await pause(1600)
}
try {
  await goto('/shop/')
  await page.getByPlaceholder('Search flowers').fill('classic rose')
  await button('Filters').click()
  await page.getByLabel('Colour').selectOption('Red')
  await page.getByLabel('Category').selectOption('Focal')
  assert.equal(await page.locator('.card').count(), 1)
  await button('Add to wishlist').click()
  await goto('/wishlist/')
  assert.equal(await page.locator('.card').count(), 1)
  await goto('/bouquets/blushing-hour/')
  await button('Customise this bouquet').click()
  await page.waitForURL('**/builder/')
  await visual()
  await shot('pink')
  console.log('Loaded bouquet', (await saved()).draft.stems.length)
  await button('Add Tulip').click()
  await button('Increase Tulip').click()
  await button('Decrease Tulip').click()
  await button('Undo').click()
  assert.equal((await saved()).draft.stems.length, 17)
  await button('Redo').click()
  assert.equal((await saved()).draft.stems.length, 16)
  await button('Blush Tulip').click()
  await page.locator('.editing').getByRole('button', { name: 'White', exact: true }).click()
  await page.getByLabel('Bloom').selectOption('Opening')
  await page.getByLabel('Variation').selectOption('2')
  await button('Wrap').click()
  await page.getByRole('combobox', { name: 'Wrapping' }).selectOption('4')
  await page.getByRole('combobox', { name: 'Ribbon' }).selectOption('3')
  await button('Extras').click()
  await page.getByPlaceholder('Write a personal note').fill('For you, always.')
  await page.getByLabel('Tea tin').check()
  await button('Review').click()
  await button('Save design').click()
  await button('Share design').click()
  const link = await page.getByLabel('Design URL').inputValue()
  await button('Close').click()
  await goto('/saved/')
  await button('Load design').click()
  await visual()
  await goto(new URL(link).pathname + new URL(link).hash)
  await visual()
  assert.equal((await saved()).draft.card, 'For you, always.')
  await button('Zoom in').click()
  await page.getByLabel('View angle').selectOption('Top')
  await pause(500)
  await shot('top')
  await button('Reset camera').click()
  const rect = await page.locator('canvas').boundingBox()
  const rotate = async () => {
    await page.mouse.move(rect.x + rect.width * 0.5, rect.y + rect.height * 0.38)
    await page.mouse.down()
    await page.mouse.move(rect.x + rect.width * 0.61, rect.y + rect.height * 0.34, { steps: 6 })
    await page.mouse.up()
    await pause(700)
  }
  await rotate()
  await page.getByLabel('View angle').selectOption('Top')
  await pause(500)
  await button('Move stems').click()
  for (const f of [0.5, 0.46, 0.55, 0.4]) {
    const x = rect.x + rect.width * f,
      y = rect.y + rect.height * 0.5
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 36, y - 12, { steps: 3 })
    await page.mouse.up()
    if ((await saved()).draft.stems.some((s) => s.manual)) break
  }
  assert.ok((await saved()).draft.stems.some((s) => s.manual))
  await button('Reset camera').click()
  console.log(
    'Dragged',
    (await saved()).draft.stems.some((s) => s.manual),
  )
  const dl = page.waitForEvent('download')
  await button('Download preview').click()
  console.log('Preview', (await dl).suggestedFilename())
  await button('Add to bag').click()
  await page.getByRole('link', { name: 'Edit', exact: true }).click()
  await button('Update bag').click()
  await page.getByText('View bag & apply coupon').click()
  await page.getByLabel('Coupon').fill('bloom10')
  await button('Apply').click()
  await shot('bag')
  await page.getByRole('link', { name: 'Checkout' }).click()
  await button('Place demo order').click()
  assert.equal(await page.locator('form.columns:invalid').count(), 1)
  for (const [name, val] of Object.entries({
    customer: 'Demo Buyer',
    phone: '9800000000',
    email: 'test@example.com',
    recipient: 'My Friend',
    recipientPhone: '9800000001',
    area: 'Lakeside',
    address: 'House 5',
    date: '2029-06-03',
    message: 'Thank you',
  }))
    await page.locator('form.columns [name=' + name + ']').fill(val)
  await shot('checkout')
  await button('Place demo order').click()
  await page.waitForURL('**/confirmation/**')
  await visual()
  await shot('confirmed')
  await page.getByText('View florist demo').click()
  await button('Accept request').click()
  await button('Mark as preparing').click()
  await button('Mark as ready for delivery').click()
  await button('Mark as delivered').click()
  await goto('/orders/')
  assert.equal((await saved()).orders[0].status, 'Delivered')
  assert.equal((await saved()).orders[0].lines[0].design.stems.length, 16)
  console.log('Order persisted, errors:', errors.length)
  assert.equal(errors.length, 0)
} finally {
  await shot('last')
  await browser.close()
}
