import { launch } from './browser.mjs'
import assert from 'node:assert/strict'
const { browser, page, size, goto, shot, errors } = await launch()
const button = (name) => page.getByRole('button', { name, exact: true })
try {
  await goto('/virtual-florist/')
  await button('Find bouquets').click()
  await page.locator('#ideas article').first().waitFor()
  assert.equal(await page.locator('#ideas article').count(), 3)
  await page.waitForTimeout(2400)
  await shot('recommendations')
  await button('Open in builder').first().click()
  await page.waitForURL('**/builder/')
  await page.waitForTimeout(1500)
  await shot('recommended-build')
  await goto('/florist/')
  await button('Inventory').click()
  await page.getByLabel('Peony', { exact: true }).fill('0')
  await button('Save changes').click()
  await goto('/flowers/peony/')
  await page.getByText('Peony has 0 stems available.', { exact: false }).waitFor()
  assert.ok(await button('Add to bag').isDisabled())
  await goto('/shop/')
  await button('Change layout').click()
  await page.waitForTimeout(700)
  await button('Quick view').first().click()
  await page.getByRole('dialog').waitFor()
  await page.getByRole('dialog').getByRole('button', { name: 'Add to bag', exact: true }).click()
  await page.getByRole('link', { name: 'Checkout' }).waitFor()
  await size(375, 667)
  await shot('mobile-drawer')
  await page.keyboard.press('Escape')
  await button('Menu').click()
  // The footer has the same link, but it sits behind the open menu.
  await page.getByRole('dialog').getByRole('link', { name: 'FAQs' }).click()
  await page.waitForURL('**/faq/')
  // A bouquet can begin with greenery alone, which has no separate stem leaves to draw.
  await size(1440, 900)
  await goto('/builder/')
  await button('Reset bouquet').click()
  await button('Add Eucalyptus').click()
  await page.locator('canvas').first().waitFor()
  await page.waitForTimeout(1500)
  assert.equal(await page.getByText('Retry 3D').count(), 0)
  console.log(
    'Guided florist, stock editing, quick shopping, narrow drawer, navigation and greenery:',
    errors.length,
    'errors',
  )
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
