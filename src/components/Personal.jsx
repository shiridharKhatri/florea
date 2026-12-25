'use client'
import { useRouter } from 'next/navigation'
import { useShop } from '../stores/shop'
import { Grid, editDesign } from './shop/Products'
import { ProductService } from '../services/local'
import { price, money } from '../services/pricing'
import { Action, Empty } from './shared'
import { Still } from './Preview'
export function Personal({ saved }) {
  const router = useRouter(),
    s = useShop(),
    items = saved ? s.saved : s.wishlist
  return (
    <main className="page">
      <h1>{saved ? 'Saved bouquets' : 'Wishlist'}</h1>
      {!items.length ? (
        <Empty
          href={saved ? '/builder/' : '/shop/'}
          label={saved ? 'Start designing' : 'Find flowers'}
        >
          {saved ? 'Save a design to return to it here.' : 'Heart the flowers you love.'}
        </Empty>
      ) : saved ? (
        <div className="grid">
          {items.map((d) => (
            <article key={d.id}>
              <Still d={d} small />
              <h3>{d.name}</h3>
              <p>
                {d.stems.length} stems · {money(price(d, s.settings).total)}
              </p>
              <div className="actions">
                <Action
                  onClick={() => {
                    s.load(d)
                    router.push('/builder/')
                  }}
                >
                  Load design
                </Action>
                <button onClick={() => s.put({ saved: items.filter((x) => x.id !== d.id) })}>
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Grid items={items.map(ProductService.find).filter(Boolean)} />
      )}
    </main>
  )
}
