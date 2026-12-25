'use client'
import Link from 'next/link'
import { useState } from 'react'
import { occasions, slugify } from '../data/flowers'
import { bouquets } from '../data/bouquets'
import { journal, pages, faq } from '../data/editorial'
import { zones } from '../data/options'
import { useShop } from '../stores/shop'
import { money } from '../services/pricing'
import { Action, Accordion } from './shared'
import { Grid } from './shop/Products'
export function OccasionLinks() {
  return (
    <div className="occasionLinks">
      {occasions.map((s, i) => (
        <Link prefetch={false} key={s} href={'/occasions/' + slugify(s) + '/'}>
          {i < 4 && (
            <div className="reveal">
              <img loading="lazy" alt="" src={bouquets[[0, 1, 2, 9][i]].gallery[0]} />
            </div>
          )}
          {s}
        </Link>
      ))}
    </div>
  )
}
export function JournalLinks({ limit = 8 }) {
  return (
    <div className="stories">
      {journal.slice(0, limit).map((p) => (
        <Link prefetch={false} key={p.id} href={'/journal/' + p.id + '/'}>
          <div className="reveal">
            <img alt="" loading="lazy" src={'/images/' + p.image + '.webp'} />
          </div>
          <h3>{p.title}</h3>
          <p>{p.paragraphs[0]}</p>
        </Link>
      ))}
    </div>
  )
}
export function Read({ id }) {
  const [season, set] = useState(0),
    { settings, notify } = useShop()
  const article = journal.find((x) => x.id === id)
  if (article)
    return (
      <main className="page reading">
        <h1>{article.title}</h1>
        <img alt={article.title} src={'/images/' + article.image + '.webp'} />
        {article.paragraphs.map((t) => (
          <p key={t}>{t}</p>
        ))}
        <Link prefetch={false} className="textlink" href="/journal/">
          Back to journal
        </Link>
      </main>
    )
  if (pages[id]) {
    const [title, intro, ...copy] = pages[id]
    return (
      <main className="page essay">
        <div>
          <h1>{title}</h1>
          <h3>{intro}</h3>
          {copy.map((t) => (
            <p key={t}>{t}</p>
          ))}
          {['weddings', 'corporate'].includes(id) ? (
            <Action href="/contact/">Draft an enquiry</Action>
          ) : (
            <Action href="/builder/">Create a bouquet</Action>
          )}
        </div>
        <img
          src={
            '/images/' +
            ({ weddings: 'quiet-devotion', corporate: 'ivory-light', 'flower-care': 'garden-rose' }[
              id
            ] || 'studio') +
            '.webp'
          }
          alt={title}
        />
      </main>
    )
  }
  if (id === 'contact')
    return (
      <main className="page essay">
        <div>
          <h1>Contact us</h1>
          <p>
            Sample studio · Lakeside, Pokhara, Nepal
            <br />
            hello@florea.example · 9 am to 5 pm
          </p>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              const a = document.createElement('a')
              a.href = URL.createObjectURL(
                new Blob([new FormData(e.target).get('brief')], { type: 'text/plain' }),
              )
              a.download = 'Florea-enquiry.txt'
              a.click()
              setTimeout(() => URL.revokeObjectURL(a.href), 1000)
              notify('Draft downloaded. Nothing was sent.')
            }}
          >
            <label>
              Enquiry draft
              <textarea
                name="brief"
                required
                rows="6"
                placeholder="Date, occasion, location and flowers you love"
              />
            </label>
            <Action>Download draft</Action>
            <small>Local demonstration. No message is sent.</small>
          </form>
        </div>
        <img alt="The workbench" src="/images/studio.webp" />
      </main>
    )
  if (id === 'faq')
    return (
      <main className="page reading">
        <h1>Frequently asked questions</h1>
        <Accordion rows={faq} />
      </main>
    )
  if (id === 'delivery')
    return (
      <main className="page reading">
        <h1>Delivery</h1>
        <p>
          Choose a date from tomorrow and a window of 9 am to noon, noon to 3 pm or 3 to 6 pm. Add a
          nearby landmark for the recipient.
        </p>
        {Object.entries(zones).map(([k, n]) => (
          <h3 className="row" key={k}>
            {k}
            <span>{money(settings.zones?.[k] ?? n)}</span>
          </h3>
        ))}
        <p>Example zones and charges for the local demo. No courier is dispatched.</p>
      </main>
    )
  if (id === 'collections')
    return (
      <main className="page">
        <h1>Seasonal collections</h1>
        <div className="choices">
          {['Spring blush', 'Summer gold', 'Autumn velvet', 'Winter white'].map((v, i) => (
            <button key={v} aria-pressed={i === season} onClick={() => set(i)}>
              {v}
            </button>
          ))}
        </div>
        <Grid
          items={[
            [0, 2, 4, 7, 23, 27],
            [3, 5, 15, 17, 21, 26],
            [11, 13, 16, 24, 25, 29],
            [1, 8, 9, 12, 14, 18],
          ][season].map((i) => bouquets[i])}
        />
      </main>
    )
  return (
    <main className="page">
      <h1>{id === 'journal' ? 'Flower journal' : 'Shop by occasion'}</h1>
      {id === 'journal' ? <JournalLinks /> : <OccasionLinks />}
    </main>
  )
}
