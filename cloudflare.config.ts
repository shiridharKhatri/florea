import { defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'florea',
    compatibilityDate: '2026-12-25',
    assets: {
      htmlHandling: 'auto-trailing-slash',
      notFoundHandling: '404-page',
    },
  },
})
