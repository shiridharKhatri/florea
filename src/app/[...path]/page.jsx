import { notFound } from 'next/navigation'
import { routes, meta, origin } from '../../data/routes'
import { occasions, slugify } from '../../data/flowers'
import { Listing, ProductPage } from '../../components/shop/Products'
import { Read } from '../../components/Read'
import { Cart, Checkout, Orders } from '../../components/shop/Orders'
import { Personal } from '../../components/Personal'
import { Profile } from '../../components/Florist'
export const dynamicParams = false
export function generateStaticParams() {
  return routes.map((r) => ({ path: r.path.split('/') }))
}
async function lookup(params) {
  const { path } = await params
  return routes.find((r) => r.path === path.join('/')) || notFound()
}
export async function generateMetadata({ params }) {
  const r = await lookup(params)
  return meta(r.path, r.title, r.description, r.image)
}
function Content({ area, id }) {
  if (['shop', 'flowers', 'bouquets'].includes(area))
    return id ? <ProductPage id={id} /> : <Listing type={area} />
  if (area === 'occasions' && id)
    return <Listing occasion={occasions.find((o) => slugify(o) === id)} />
  if (area === 'cart')
    return (
      <main>
        <Cart />
      </main>
    )
  if (area === 'wishlist' || area === 'saved') return <Personal saved={area === 'saved'} />
  if (area === 'checkout') return <Checkout />
  if (area === 'orders' || area === 'confirmation')
    return <Orders confirmation={area === 'confirmation'} />
  if (area === 'profile') return <Profile />
  return <Read id={id || area} />
}
export default async function Route({ params }) {
  const r = await lookup(params),
    [area, id] = r.path.split('/')
  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'FLOREA', item: origin + '/' },
        { '@type': 'ListItem', position: 2, name: r.title, item: origin + '/' + r.path + '/' },
      ],
    },
  ]
  if (r.image)
    schema.push({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: r.title,
      image: origin + r.image,
      description: r.description,
    })
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <Content area={area} id={id} />
    </>
  )
}
