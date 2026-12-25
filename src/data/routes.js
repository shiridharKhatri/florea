import { products, ProductService } from '../services/local.js'
import { occasions, slugify } from './flowers.js'
import { journal, pages } from './editorial.js'
export const origin = process.env.NEXT_PUBLIC_BASE_URL || 'https://florea.example'
export const titles = {
  shop: 'Shop all flowers',
  flowers: 'By the stem',
  bouquets: 'Signature bouquets',
  occasions: 'Shop by occasion',
  collections: 'Seasonal collections',
  journal: 'Flower journal',
  wishlist: 'Wishlist',
  saved: 'Saved bouquets',
  cart: 'Your bag',
  checkout: 'Checkout',
  confirmation: 'Order confirmation',
  orders: 'Order history',
  profile: 'Profile',
  contact: 'Contact',
  faq: 'Frequently asked questions',
  delivery: 'Delivery',
  ...Object.fromEntries(Object.entries(pages).map(([id, p]) => [id, p[0]])),
}
export const routes = [
  ...Object.entries(titles).map(([path, title]) => ({ path, title })),
  ...products.map((p) => ({
    path: ProductService.href(p).slice(1, -1),
    title: p.name,
    description: p.description,
    image: p.gallery[0],
  })),
  ...occasions.map((o) => ({ path: 'occasions/' + slugify(o), title: o + ' flowers' })),
  ...journal.map((a) => ({
    path: 'journal/' + a.id,
    title: a.title,
    description: a.paragraphs[0],
  })),
]
export function meta(path, title, copy, image = '/images/studio.webp') {
  const url = '/' + (path ? path + '/' : ''),
    description =
      copy ||
      title +
        ' from FLOREA. Select flowers, arrange a personal bouquet and explore delivery across Nepal in our local demonstration boutique.'
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { url, title, description, images: [image] },
  }
}
