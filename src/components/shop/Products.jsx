'use client'
import Link from 'next/link'
import { useEffect, useState, useMemo } from 'react'
import { Plus, Grid2X2, Rows2, SlidersHorizontal, ZoomIn, Box, Search } from 'lucide-react'
import { flowers, occasions, colors } from '../../data/flowers'
import { bouquets } from '../../data/bouquets'
import { ProductService as service, products, InventoryService } from '../../services/local'
import { price, money, stockError } from '../../services/pricing'
import { useShop } from '../../stores/shop'
import { Action, Select, Swatches, Wish, Modal, Accordion, Qty, Empty } from '../shared'
import Preview, { warm } from '../Preview'
import { useRouter } from 'next/navigation'
import { wraps, ribbons } from '../../data/options'
import { useGalleryFlip } from '../../animations/layout'
import { uid } from '../../engine/design'
export function editDesign(d, router) {
  const state = useShop.getState()
  state.load({ ...d, id: uid(), loose: false })
  state.open('')
  router.push('/builder/')
}
export function Card({ p }) {
  const [quick, setQuick] = useState(false),
    [color, choose] = useState(p.rows ? 'Signature' : p.color)
  const settings = useShop((s) => s.settings),
    design = useMemo(() => service.design(p, color), [p, color])
  const link = service.href(p),
    available = !stockError([{ design, qty: 1 }], settings)
  return (
    <article className="card">
      <div className={'plate ' + (p.rows ? 'bq' : '')}>
        <Link prefetch={false} href={link}>
          <img loading="lazy" alt={p.name} src={p.thumbnail} />
        </Link>
        <Wish id={p.id} />
        <button className="quick" onClick={() => setQuick(true)}>
          Quick view
        </button>
        <button
          className="plus"
          aria-label={'Add ' + p.name + ' to bag'}
          disabled={!available}
          onClick={() => useShop.getState().add(design)}
        >
          <Plus />
        </button>
      </div>
      <div className="row">
        <h3>
          <Link prefetch={false} href={link}>
            {p.name}
          </Link>
        </h3>
        <span>{available ? money(price(design, settings).total) : 'Sold out'}</span>
      </div>
      {p.rows ? (
        <>
          <small>{p.species.join(', ')}</small>
          <div className="choices">
            {p.options.map((o) => (
              <button key={o} aria-pressed={o === color} onClick={() => choose(o)}>
                {o}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="row">
          <small>Per stem</small>
          <Swatches options={p.options} value={color} set={choose} />
        </div>
      )}
      {quick && (
        <Modal title={p.name} close={() => setQuick(false)}>
          <Detail p={p} initial={color} quick close={() => setQuick(false)} />
        </Modal>
      )}
    </article>
  )
}
export function Grid({ items, editorial = false }) {
  return (
    <div className={'grid ' + (editorial ? 'editorial' : '')}>
      {items.map((p) => (
        <Card key={p.id} p={p} />
      ))}
    </div>
  )
}
export function Listing({ type = 'shop', occasion, season }) {
  const settings = useShop((s) => s.settings),
    recent = useShop((s) => s.recent)
  const [query, q] = useState(''),
    [color, c] = useState('All colours'),
    [cat, k] = useState('All types'),
    [event, e] = useState(occasion || 'All occasions'),
    [max, m] = useState(18000),
    [available, a] = useState(false),
    [sort, o] = useState('Featured'),
    [list, l] = useState(false),
    [show, v] = useState(false)
  useEffect(() => {
    q(new URLSearchParams(location.search).get('q') || '')
  }, [])
  const { warm, capture } = useGalleryFlip(list)
  const all =
    type === 'bouquets' || occasion || season ? bouquets : type === 'flowers' ? flowers : products
  const amount = (p) =>
    p.rows
      ? price(service.design(p, 'Signature'), settings).total
      : (settings.prices?.[p.id] ?? p.price)
  const result = all.filter(
    (p) =>
      (!season || season.includes(p.index)) &&
      [p.name, p.description, ...[p.species].flat()]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (color === 'All colours' || (p.colors || p.options).includes(color)) &&
      (cat === 'All types' || cat === p.category) &&
      (event === 'All occasions' || p.occasion.includes(event)) &&
      amount(p) <= max &&
      (!available ||
        !stockError(
          [{ design: service.design(p, p.rows ? 'Signature' : p.color), qty: 1 }],
          settings,
        )),
  )
  if (sort !== 'Featured')
    result.sort((a, b) =>
      sort === 'Name'
        ? a.name.localeCompare(b.name)
        : (amount(a) - amount(b)) * (sort === 'Price low first' ? 1 : -1),
    )
  return (
    <main className="page">
      <h1>
        {occasion ||
          {
            flowers: 'Flowers by the stem',
            shop: 'The flower shop',
            bouquets: 'Signature bouquets',
          }[type]}
      </h1>
      <div className="filters">
        <label className="search">
          <Search />
          <input
            placeholder="Search flowers"
            aria-label="Search flowers"
            type="search"
            value={query}
            onChange={(e) => q(e.target.value)}
          />
        </label>
        <button onClick={() => v(!show)} aria-expanded={show}>
          <SlidersHorizontal />
          Filters
        </button>
        <Select
          label=""
          options={['Featured', 'Name', 'Price low first', 'Price high first']}
          value={sort}
          set={o}
        />
        <button
          aria-label="Change layout"
          onPointerEnter={warm}
          onFocus={warm}
          onClick={async () => {
            await capture()
            l((was) => !was)
          }}
        >
          {list ? <Grid2X2 /> : <Rows2 />}
        </button>
      </div>
      {show && (
        <div className="filterpanel">
          {type !== 'bouquets' && !occasion && (
            <Select
              options={['All types', ...new Set(all.map((p) => p.category))]}
              value={cat}
              set={k}
              label="Category"
            />
          )}
          <Select
            options={['All colours', ...new Set(all.flatMap((p) => p.colors || p.options))]}
            value={color}
            set={c}
            label="Colour"
          />
          {!occasion && (
            <Select
              options={['All occasions', ...occasions]}
              value={event}
              set={e}
              label="Occasion"
            />
          )}
          <label>
            Up to {money(max)}
            <input
              type="range"
              min="100"
              max="18000"
              step="100"
              value={max}
              onChange={(e) => m(+e.target.value)}
            />
          </label>
          <label>
            <input type="checkbox" checked={available} onChange={(e) => a(e.target.checked)} /> In
            stock
          </label>
        </div>
      )}
      <p>{result.length} designs · Illustrative prices</p>
      {result.length ? (
        <Grid items={result} editorial={list} />
      ) : (
        <Empty>Try a different flower or filter.</Empty>
      )}
      {!!recent.length && (
        <>
          <h2>Recently viewed</h2>
          <Grid items={recent.map(service.find).filter(Boolean).slice(0, 4)} />
        </>
      )}
    </main>
  )
}
export function Detail({ p, initial, quick, close }) {
  const [option, set] = useState(initial || (p.rows ? 'Signature' : p.color)),
    [qty, num] = useState(1),
    [view, change] = useState(0),
    [zoom, z] = useState(false)
  const { settings, ready, add } = useShop(),
    router = useRouter(),
    d = useMemo(() => service.design(p, option), [p, option])
  useEffect(() => {
    if (!ready) return
    const state = useShop.getState()
    state.put({ recent: [p.id, ...state.recent.filter((x) => x !== p.id)].slice(0, 8) })
  }, [p.id, ready])
  const error = stockError([{ design: d, qty }], settings)
  return (
    <div className="detail">
      <div onPointerEnter={() => warm(d)} onFocus={() => warm(d)}>
        <div className="gallery">
          {view === 2 ? (
            <Preview d={d} tools />
          ) : (
            <button onClick={() => z(true)} aria-label="Zoom photo">
              <img alt={p.name} src={p.gallery[view]} />
              <ZoomIn />
            </button>
          )}
        </div>
        <div className="choices">
          {['Portrait', 'Detail', '3D preview'].map((v, i) => (
            <button key={v} onClick={() => change(i)} aria-pressed={i === view}>
              {i === 2 && <Box />}
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="info">
        <div className="row">
          <h1>{p.name}</h1>
          <Wish id={p.id} />
        </div>
        <h3>{money(price(d, settings).total * qty)}</h3>
        <small>Illustrative price</small>
        <p>{p.description}</p>
        {p.rows ? (
          <Select
            label="Size"
            value={option}
            options={p.options}
            set={(v) => {
              set(v)
              change(2)
            }}
          />
        ) : (
          <>
            <p>Colour · {option}</p>
            <Swatches
              options={p.options}
              value={option}
              set={(v) => {
                set(v)
                change(2)
              }}
            />
          </>
        )}
        <div className="row buy">
          <Qty value={qty} set={num} min={1} />
          <Action
            disabled={!!error}
            onClick={() => {
              if (add(d, qty)) close?.()
            }}
          >
            Add to bag
          </Action>
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="textlink" onClick={() => editDesign(d, router)}>
          {p.rows ? 'Customise this bouquet' : 'Design with this stem'}
        </button>
        {quick ? (
          <Link prefetch={false} className="textlink" href={service.href(p)}>
            Full details
          </Link>
        ) : (
          <Accordion
            rows={[
              [
                p.rows ? 'In this bouquet' : 'Stem details',
                p.rows
                  ? [...new Set(d.stems.map((s) => s.flower))]
                      .map(
                        (id) =>
                          d.stems.filter((s) => s.flower === id).length +
                          ' × ' +
                          service.find(id).name,
                      )
                      .join(', ') +
                    ' · ' +
                    wraps[d.wrap] +
                    ' · ' +
                    ribbons[d.ribbon]
                  : p.dimensions + ' · ' + p.category,
              ],
              ['Flower care', p.care],
              [
                'Delivery',
                'Choose Pokhara, Kathmandu, Lalitpur or Bhaktapur at checkout. Demo only.',
              ],
            ]}
          />
        )}
      </div>
      {zoom && (
        <Modal title="Image detail" close={() => z(false)}>
          <img className="blowup" alt={p.name} src={p.gallery[view]} />
        </Modal>
      )}
    </div>
  )
}
export function ProductPage({ id }) {
  const p = service.find(id)
  return (
    <main className="page">
      <Detail p={p} />
      <h2>You might also love</h2>
      <Grid items={p.related.map(service.find)} />
    </main>
  )
}
