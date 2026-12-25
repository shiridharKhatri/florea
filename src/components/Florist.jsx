'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useShop } from '../stores/shop'
import { flowers, occasions } from '../data/flowers'
import { bouquets } from '../data/bouquets'
import { zones } from '../data/options'
import { statuses, CustomerService } from '../services/local'
import { recommend } from '../services/recommendations'
import { price, money } from '../services/pricing'
import { Action, Empty, Select } from './shared'
import { Ticket, ContactFields } from './shop/Orders'
import { Grid, editDesign } from './shop/Products'
import Preview from './Preview'
export function Florist() {
  const { orders, settings, put, notify } = useShop(),
    [tab, set] = useState('Overview')
  const queue = orders.filter((o) => tab === 'Overview' || o.status === tab)
  const manage = { Inventory: 'stock', Pricing: 'prices', Delivery: 'zones' }[tab]
  return (
    <main className="page">
      <h1>Florist workroom</h1>
      <p>Local demonstration · Orders and changes are only visible in this browser.</p>
      <div className="choices worktabs">
        {['Overview', ...statuses, 'Inventory', 'Pricing', 'Delivery', 'Bouquet library'].map(
          (t) => (
            <button key={t} aria-pressed={t === tab} onClick={() => set(t)}>
              {t}
              {statuses.includes(t) ? ' (' + orders.filter((o) => o.status === t).length + ')' : ''}
            </button>
          ),
        )}
      </div>
      {manage ? (
        <form
          key={manage}
          onSubmit={(e) => {
            e.preventDefault()
            put({
              settings: {
                ...settings,
                [manage]: Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, +v])),
              },
            })
            notify('Local settings saved')
          }}
        >
          <h2>{tab}</h2>
          <p>{manage === 'stock' ? 'Available stems' : 'Prices in NPR'}</p>
          <div className="admin">
            {(manage === 'zones'
              ? Object.keys(zones).map((id) => ({ id, name: id }))
              : flowers
            ).map((f) => (
              <label key={f.id}>
                {f.name}
                <input
                  name={f.id}
                  type="number"
                  required
                  min={manage === 'prices' ? 1 : 0}
                  max="99999"
                  defaultValue={
                    settings[manage]?.[f.id] ??
                    (manage === 'stock' ? f.stock : manage === 'zones' ? zones[f.id] : f.price)
                  }
                />
              </label>
            ))}
          </div>
          <Action>Save changes</Action>
        </form>
      ) : tab === 'Bouquet library' ? (
        <Grid items={bouquets} />
      ) : queue.length ? (
        queue.map((o) => <Ticket key={o.id} order={o} florist />)
      ) : (
        <Empty label="Create a bouquet" href="/builder/">
          No {tab === 'Overview' ? '' : tab.toLowerCase()} requests yet.
        </Empty>
      )}
    </main>
  )
}
export function Profile() {
  const { profile, put, notify, ready } = useShop(),
    [city, set] = useState('')
  return (
    <main className="page">
      <h1>Your profile</h1>
      <p>Demo details for checkout, saved on this device.</p>
      {ready && (
        <form
          className="formgrid"
          onSubmit={(e) => {
            e.preventDefault()
            put({
              profile: CustomerService.profile({
                ...Object.fromEntries(new FormData(e.target)),
                city: city || profile.city || 'Pokhara',
              }),
            })
            notify('Profile saved')
          }}
        >
          <ContactFields profile={profile} />
          <Select
            options={Object.keys(zones)}
            label="City"
            set={set}
            value={city || profile.city || 'Pokhara'}
          />
          <Action>Save profile</Action>
        </form>
      )}
      <div className="actions">
        <Action href="/orders/">Order history</Action>
        <Action href="/saved/">Saved bouquets</Action>
      </div>
    </main>
  )
}
export function Guide() {
  const router = useRouter(),
    settings = useShop((s) => s.settings)
  const [prefs, set] = useState({
      recipient: 'A friend',
      occasion: 'Birthday',
      budget: 3500,
      color: 'Blush',
      mood: 'Tender',
      density: 'Abundant',
      avoid: [],
    }),
    [items, show] = useState(null)
  const answers = {
    recipient: ['Who is it for?', ['A friend', 'My partner', 'Family', 'A colleague', 'Myself']],
    occasion: ['Occasion', occasions],
    color: ['Favourite colour', [...new Set(flowers.flatMap((f) => f.options))]],
    mood: ['Mood', ['Tender', 'Joyful', 'Dramatic', 'Calm']],
    density: ['Fullness', ['Minimal', 'Abundant']],
  }
  function run(p) {
    set(p)
    show(recommend(p, settings))
    setTimeout(() => document.getElementById('ideas')?.scrollIntoView({ block: 'start' }), 40)
  }
  return (
    <main className="page">
      <h1>Virtual florist</h1>
      <p>
        A guided selection based on local flower pairings and your preferences. The budget includes
        arranging and wrapping, before delivery.
      </p>
      <form
        className="formgrid"
        onSubmit={(e) => {
          e.preventDefault()
          run(prefs)
        }}
      >
        {Object.entries(answers).map(([key, [label, options]]) => (
          <Select
            key={key}
            {...{ label, options }}
            value={prefs[key]}
            set={(v) => set({ ...prefs, [key]: v })}
          />
        ))}
        <label>
          Budget in NPR
          <input
            min="500"
            max="100000"
            required
            type="number"
            value={prefs.budget}
            onChange={(e) => set({ ...prefs, budget: e.target.value })}
          />
        </label>
        <details>
          <summary>Flowers to avoid ({prefs.avoid.length})</summary>
          {flowers.map((f) => (
            <label key={f.id}>
              <input
                type="checkbox"
                checked={prefs.avoid.includes(f.id)}
                onChange={(e) =>
                  set({
                    ...prefs,
                    avoid: e.target.checked
                      ? [...prefs.avoid, f.id]
                      : prefs.avoid.filter((x) => x !== f.id),
                  })
                }
              />
              {f.name}
            </label>
          ))}
        </details>
        <div className="actions">
          <Action>Find bouquets</Action>
          <button
            type="button"
            className="textlink"
            onClick={() =>
              run({
                ...prefs,
                ...Object.fromEntries(
                  ['color', 'mood', 'density'].map((k) => [
                    k,
                    answers[k][1][Math.floor(Math.random() * answers[k][1].length)],
                  ]),
                ),
              })
            }
          >
            Surprise me
          </button>
        </div>
      </form>
      {items && (
        <div id="ideas" className="grid">
          {items.length ? (
            items.map((d) => (
              <article key={d.id}>
                <Preview d={d} quality="Medium" settled />
                <h3>{d.name}</h3>
                <p>
                  {d.stems.length} stems · {money(price(d, settings).total)}
                </p>
                <p>{[...new Set(d.stems.map((s) => s.color + ' ' + s.flower))].join(', ')}</p>
                <Action onClick={() => editDesign(d, router)}>Open in builder</Action>
              </article>
            ))
          ) : (
            <p>Try a higher budget or allow more flowers.</p>
          )}
        </div>
      )}
    </main>
  )
}
