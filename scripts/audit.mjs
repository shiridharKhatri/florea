// Optional Lighthouse audit of the finished site, served locally with compression.
// OUT chooses another build folder, so two builds can be compared.
import fs from 'node:fs/promises'
import { serve } from './serve.mjs'
const directory = process.env.AUDIT_MODULES
const { default: lighthouse } = await import(
  directory ? directory + '/lighthouse/core/index.js' : 'lighthouse'
)
const { default: puppeteer } = await import(
  directory ? directory + '/puppeteer/lib/puppeteer/puppeteer.js' : 'puppeteer'
)
const site = await serve(0, process.env.OUT || 'out')
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME,
  pipe: true,
  headless: true,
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
    : [],
})
try {
  const page = await browser.newPage()
  const { lhr } = await lighthouse(
    site.origin + '/',
    {
      logLevel: 'error',
      onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
      output: 'json',
      disableStorageReset: true,
      maxWaitForLoad: 30000,
    },
    undefined,
    page,
  )
  const report = {
    version: lhr.lighthouseVersion,
    errors: lhr.runtimeError,
    warnings: lhr.runWarnings,
    scores: Object.fromEntries(Object.entries(lhr.categories).map(([k, a]) => [k, a.score])),
    metrics: lhr.audits.metrics.details?.items[0],
    failures: Object.values(lhr.audits)
      .filter((a) => a.score === 0)
      .map((a) => a.id),
  }
  await fs.mkdir('test-results', { recursive: true })
  await fs.writeFile('test-results/lighthouse.json', JSON.stringify(lhr))
  console.log(JSON.stringify(report, null, 2))
} finally {
  await browser.close()
  site.close()
}
