import { chromium } from '@playwright/test'
import fs from 'node:fs/promises'
import path from 'node:path'
export const origin = 'https://florea.test'
export async function launch() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: process.env.SINGLE
      ? [
          '--single-process',
          '--in-process-gpu',
          '--no-zygote',
          '--enable-webgl',
          '--ignore-gpu-blocklist',
          '--enable-unsafe-swiftshader',
          '--use-angle=swiftshader-webgl',
        ]
      : process.env.ANGLE
        ? // A real GPU, for example ANGLE=metal on a Mac. Far quicker than software rendering.
          ['--use-angle=' + process.env.ANGLE, '--enable-gpu', '--ignore-gpu-blocklist']
        : ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(18000)
  const errors = []
  page.on('console', (msg) => {
    if (['warning', 'error'].includes(msg.type())) {
      console.log(msg.type(), msg.text().slice(0, 260))
      if (msg.type() === 'error') errors.push(msg.text())
    }
  })
  page.on('pageerror', (e) => {
    console.log(e.stack?.slice(0, 550))
    errors.push(e.message)
  })
  await page.route('**/*', async (r) => {
    const u = new URL(r.request().url())
    if (u.origin !== origin) return r.abort()
    const file = path.resolve(
      'out',
      '.' + decodeURIComponent(u.pathname) + (u.pathname.endsWith('/') ? 'index.html' : ''),
    )
    if (!file.startsWith(path.resolve('out') + '/')) return r.abort()
    try {
      const body = await fs.readFile(file)
      return r.fulfill({
        body,
        contentType: {
          '.js': 'application/javascript',
          '.css': 'text/css',
          '.html': 'text/html',
          '.txt': 'text/plain',
          '.webp': 'image/webp',
          '.avif': 'image/avif',
          '.woff2': 'font/woff2',
          '.glb': 'model/gltf-binary',
          '.png': 'image/png',
          '.svg': 'image/svg+xml',
        }[path.extname(file)],
      })
    } catch {
      console.log('missing', file)
      return r.fulfill({ status: 404, body: '' })
    }
  })
  const goto = async (route) => {
    await page.goto(origin + route, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(650)
    await page.evaluate(() => document.fonts.ready)
  }
  const shot = async (name) => {
    await page.screenshot({ path: 'test-results/' + name + '.jpg', quality: 87, timeout: 15000 })
  }
  const size = async (width, height) => page.setViewportSize({ width, height })
  return { page, browser, errors, goto, shot, size }
}
