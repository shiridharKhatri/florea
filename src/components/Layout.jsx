'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState, useRef } from 'react'
import {
  Menu,
  Search,
  Heart,
  ShoppingBag,
  UserRound,
  ChevronDown,
  ArrowUp,
  ArrowRight,
} from 'lucide-react'
import { Logo, Modal, Mark } from './shared'
import { Cart } from './shop/Orders'
import { useShop } from '../stores/shop'
const links = {
  Shop: 'shop',
  'By the stem': 'flowers',
  'Signature bouquets': 'bouquets',
  'Seasonal collections': 'collections',
  'Create a bouquet': 'builder',
  Occasions: 'occasions',
  'Virtual florist': 'virtual-florist',
  Weddings: 'weddings',
  Corporate: 'corporate',
  'Our studio': 'about',
  Journal: 'journal',
  'Flower care': 'flower-care',
  Contact: 'contact',
  Delivery: 'delivery',
  FAQs: 'faq',
  Profile: 'profile',
  Wishlist: 'wishlist',
  'Saved bouquets': 'saved',
  Orders: 'orders',
  'Florist demo': 'florist',
  Privacy: 'privacy',
  Terms: 'terms',
}
const nav = Object.keys(links)
function Group({ items }) {
  return items.map((t) => (
    <Link prefetch={false} key={t} href={'/' + links[t] + '/'}>
      {t}
    </Link>
  ))
}
function Footer() {
  const { put, newsletter, notify } = useShop()
  return (
    <footer>
      <div className="footcols">
        <div>
          <Mark />
          <h3>Flowers, made personal.</h3>
          <p>
            Sample studio · Pokhara, Nepal
            <br />
            hello@florea.example
          </p>
          <a href="https://www.instagram.com/" target="_blank" rel="noreferrer">
            Instagram (demo)
          </a>
        </div>
        {[nav.slice(0, 7), nav.slice(7, 15), nav.slice(15, 20)].map((group) => (
          <div key={group[0]}>
            <Group items={group} />
          </div>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            put({ newsletter: new FormData(e.target).get('email') })
            notify('Preference saved on this device')
          }}
        >
          <h3>Studio letters</h3>
          <p>
            {newsletter
              ? 'Saved locally. No mail will be sent.'
              : 'Newsletter demo · stored locally'}
          </p>
          <div className="row">
            <input
              name="email"
              type="email"
              placeholder="Email address"
              aria-label="Newsletter email"
              required
            />
            <button aria-label="Save newsletter preference">
              <ArrowRight />
            </button>
          </div>
        </form>
      </div>
      <img src="/wordmark.svg" alt="FLOREA" />
      <div className="row">
        <small>© FLOREA · Demo store · Sample NPR pricing</small>
        <Group items={nav.slice(20)} />
        <a href="#top">
          Back to top <ArrowUp />
        </a>
      </div>
    </footer>
  )
}
export function Layout({ children }) {
  const { init, panel, open, cart, wishlist, toast } = useShop(),
    path = usePathname(),
    router = useRouter(),
    [drop, show] = useState(false),
    ref = useRef()
  const builder = path.startsWith('/builder')
  useEffect(() => {
    init()
  }, [])
  useEffect(() => {
    open('')
    show(false)
  }, [path])
  useEffect(() => {
    function close(e) {
      if (!ref.current?.contains(e.target) || e.key === 'Escape') show(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [])
  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header id="top" className={builder ? 'compact' : ''}>
        <button className="hamb" aria-label="Menu" onClick={() => open('menu')}>
          <Menu />
        </button>
        <Logo />
        <nav ref={ref}>
          <button aria-expanded={drop} onClick={() => show(!drop)}>
            Shop <ChevronDown size={14} />
          </button>
          <Group items={['Create a bouquet', 'Occasions', 'Our studio', 'Journal']} />
          {drop && (
            <div className="dropdown" onClick={() => show(false)}>
              <Group items={[...nav.slice(0, 4), 'Virtual florist', 'Weddings', 'Corporate']} />
            </div>
          )}
        </nav>
        <div className="utilities">
          <button aria-label="Search" onClick={() => open('search')}>
            <Search />
          </button>
          <Link prefetch={false} aria-label="Profile" href="/profile/">
            <UserRound />
          </Link>
          <Link prefetch={false} href="/wishlist/" aria-label="Wishlist">
            <Heart fill={wishlist.length ? 'currentColor' : 'none'} />
          </Link>
          <button
            aria-label={'Shopping bag, ' + cart.reduce((n, l) => n + l.qty, 0) + ' items'}
            onClick={() => open('cart')}
          >
            <ShoppingBag />
            <span key={cart.length}>{cart.reduce((v, l) => v + l.qty, 0)}</span>
          </button>
        </div>
      </header>
      <div id="content" key={path}>
        {children}
      </div>
      {!builder && <Footer />}
      {panel && (
        <Modal drawer title={panel} close={() => open('')}>
          {panel === 'cart' ? (
            <Cart drawer />
          ) : panel === 'menu' ? (
            <div className="menu" onClick={() => open('')}>
              <Group items={nav.slice(0, 20)} />
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                open('')
                location.assign(
                  '/shop/?q=' + encodeURIComponent(new FormData(e.target).get('search')),
                )
              }}
            >
              <h2>Find flowers</h2>
              <label className="search">
                <input name="search" required placeholder="Roses, peony, tulips…" />
                <button aria-label="Submit search">
                  <Search />
                </button>
              </label>
            </form>
          )}
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  )
}
