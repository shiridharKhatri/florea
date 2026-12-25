import { origin } from '../data/routes'
export const dynamic = 'force-static'
export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/checkout/', '/confirmation/', '/orders/', '/profile/', '/florist/'],
    },
    sitemap: origin + '/sitemap.xml',
  }
}
