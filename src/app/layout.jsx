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
// Browsers and their extensions write attributes into the page before React starts, which raises a
// false hydration error in development. Edge marks buttons and fields, so those marks are taken off
// again. Extensions such as ColorZilla mark the body, which suppressHydrationWarning allows below.
// It covers the attributes of that one element only, so real mistakes further down still show.
const unmark = `new MutationObserver(l=>l.forEach(({target:t})=>t.removeAttribute('fdprocessedid')))
.observe(document,{subtree:true,attributeFilter:['fdprocessedid']})`
export default function Root({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {process.env.NODE_ENV === 'development' && (
          <script dangerouslySetInnerHTML={{ __html: unmark }} />
        )}
        {['dm', 'instrument-serif-latin-400-normal'].map((name) => (
          <link
            key={name}
            rel="preload"
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
            href={'/fonts/' + name + '.woff2'}
          />
        ))}
      </head>
      <body suppressHydrationWarning>
        <Layout>{children}</Layout>
      </body>
    </html>
  )
}
