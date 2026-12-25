import { launch } from './browser.mjs'
const { page, browser, errors, goto, shot, size } = await launch()
try {
  for (const [index, s] of process.argv.slice(2).entries()) {
    const [route, w = 1440, h = 900] = s.split(',')
    await size(+w, +h)
    await goto(route)
    if (route === '/builder/')
      await page
        .getByText('Start with a garden rose')
        .click({ timeout: 3000 })
        .catch(() => {})
    await page.waitForTimeout(route.includes('builder') ? 2000 : 850)
    console.log(
      route,
      w,
      await page.evaluate(() => [
        document.title,
        document.body.scrollWidth,
        document.querySelector('main')?.innerText.slice(0, 100),
      ]),
    )
    await shot('screen' + index)
  }
} finally {
  await browser.close()
}
