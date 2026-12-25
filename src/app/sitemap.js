import { routes, origin } from '../data/routes'
export const dynamic = 'force-static'
export default function sitemap() {
  return ['', 'builder/', 'virtual-florist/', ...routes.map((r) => r.path + '/')].map((path) => ({
    url: origin + '/' + path,
  }))
}
