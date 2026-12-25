import { Layout } from '../components/Layout'
import { origin } from '../data/routes'
import '../styles/base.css'
import '../styles/home.css'
import '../styles/shop.css'
import '../styles/builder.css'
export const metadata = {
  metadataBase: new URL(origin),
  title: { default: 'FLOREA', template: '%s | FLOREA' },
}
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#f8f5ef',
}
// Edge marks buttons and fields with its own attribute before React starts. In development that
// raises a false hydration error, so the marks are taken off again. Production never reports them.
const unmark = `new MutationObserver(l=>l.forEach(({target:t})=>t.removeAttribute('fdprocessedid')))
.observe(document,{subtree:true,attributeFilter:['fdprocessedid']})`
export default function Root({ children }) {
  return (
    <html lang="en">
      <head>
        {process.env.NODE_ENV === 'development' && (
          <script dangerouslySetInnerHTML={{ __html: unmark }} />
        )}
        {['dm', 'instrument-serif-latin-400-normal', 'instrument-serif-latin-400-italic'].map(
          (name) => (
            <link
              key={name}
              rel="preload"
              as="font"
              type="font/woff2"
              crossOrigin="anonymous"
              href={'/fonts/' + name + '.woff2'}
            />
          ),
        )}
      </head>
      <body>
        <Layout>{children}</Layout>
      </body>
    </html>
  )
}
