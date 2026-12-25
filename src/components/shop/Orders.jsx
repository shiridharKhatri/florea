'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { Trash2, Check, Printer } from 'lucide-react'
import { useShop } from '../../stores/shop'
import { money, price, totals, coupons, stockError } from '../../services/pricing'
import { statuses, CustomerService } from '../../services/local'
import { wraps, ribbons, zones } from '../../data/options'
import { byId } from '../../data/flowers'
import { groups } from '../../engine/design'
import { Qty, Action, Empty, Select } from '../shared'
import Preview, { Still } from '../Preview'
function Parts({ d }) {
  return (
    <div className="parts">
      {groups(d).map((s) => (
        <div key={s.id}>
          {s.count} × {s.color} {byId[s.flower].name}
        </div>
      ))}
      {!d.loose && (
        <>
          <div>
            {d.style} · {d.wrap ? d.wrapColor + ' ' : ''}
            {wraps[d.wrap]} · {d.ribbon ? d.ribbonColor + ' ' : ''}
            {ribbons[d.ribbon]}
          </div>
          <div>{d.extras.join(', ')}</div>
          {d.card && <blockquote>“{d.card}”</blockquote>}
        </>
      )}
    </div>
  )
}
function Bill({ bill }) {
  return (
    <div className="bill">
      {Object.entries(bill).map(([k, v]) => (
        <div className="row" key={k}>
          {k}
          <span>
            {k === 'discount' && v > 0 ? '− ' : ''}
            {money(v)}
          </span>
        </div>
      ))}
    </div>
  )
}
export function Cart({ drawer = false }) {
  const { cart, quantity, open, settings, coupon, put } = useShop(),
    [code, set] = useState(coupon),
    [message, msg] = useState(''),
    [city, choose] = useState('Pokhara')
  const error = stockError(cart, settings)
  return (
    <div className={drawer ? 'bag' : 'page bag'}>
      <h1>Your bag</h1>
      {!cart.length ? (
        <Empty>Your bag is empty.</Empty>
      ) : (
        <>
          {cart.map(({ id, design: d, qty }) => {
            const bill = price(d, settings)
            return (
              <article key={id} className="bagLine">
                <Still d={d} small />
                <div>
                  <div className="row">
                    <h3>{d.name}</h3>
                    {money(bill.total * qty)}
                  </div>
                  <Parts d={d} />
                  {!d.loose && (
                    <small>
                      {Object.entries(bill.costs)
                        .filter(([, v]) => v)
                        .map(([k, v]) => k + ' ' + v)
                        .join(' · ')}{' '}
                      per bouquet
                    </small>
                  )}
                  <div className="row">
                    <Qty label={d.name} value={qty} set={(n) => quantity(id, n)} />
                    {!d.loose && (
                      <a
                        className="textlink"
                        href={'/builder/?edit=' + id}
                        onClick={() => open('')}
                      >
                        Edit
                      </a>
                    )}
                    <button aria-label={'Remove ' + d.name} onClick={() => quantity(id, 0)}>
                      <Trash2 />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
          {!drawer && (
            <>
              <Select
                label="Estimate delivery to"
                options={Object.keys(zones)}
                value={city}
                set={choose}
              />
              <form
                className="row coupon"
                onSubmit={(e) => {
                  e.preventDefault()
                  const value = code.trim().toUpperCase()
                  if (!value || coupons[value]) {
                    put({ coupon: value })
                    msg(value ? 'Discount applied' : 'Discount removed')
                  } else msg('Unknown code. Try BLOOM10.')
                }}
              >
                <input
                  value={code}
                  onChange={(e) => set(e.target.value)}
                  placeholder="Demo coupon · BLOOM10"
                  aria-label="Coupon"
                />
                <button>Apply</button>
              </form>
              <small>{message}</small>
            </>
          )}
          <Bill bill={totals(cart, city, coupon, settings)} />
          <small>Illustrative delivery to {city}. Confirm your city at checkout.</small>
          {error ? (
            <p role="alert">{error}</p>
          ) : (
            <Action href="/checkout/" onClick={() => open('')}>
              Checkout
            </Action>
          )}
          {drawer && (
            <Link className="textlink" href="/cart/" onClick={() => open('')}>
              View bag & apply coupon
            </Link>
          )}
        </>
      )}
    </div>
  )
}
const day = () => new Date(Date.now() + (24 + 5.75) * 36e5).toISOString().slice(0, 10)
function Field({ name, label, type = 'text', defaultValue = '', optional = false, ...rest }) {
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        maxLength={120}
        required={!optional}
        {...(type === 'tel'
          ? {
              pattern: '(?:[+]977)?[0-9]{10}',
              title: 'Enter ten digits, optionally prefixed with +977',
            }
          : type === 'text' && !optional
            ? { pattern: '.*\\S.*', title: 'Please enter a value' }
            : {})}
        {...rest}
      />
    </label>
  )
}
export function ContactFields({ profile }) {
  return (
    <>
      <Field name="customer" label="Your name" defaultValue={profile.customer} />
      <Field name="phone" label="Phone" type="tel" defaultValue={profile.phone} />
      <Field name="email" label="Email" type="email" defaultValue={profile.email} />
    </>
  )
}
export function Checkout() {
  const store = useShop(),
    { cart, coupon, settings, profile } = store,
    router = useRouter()
  const [city, set] = useState(profile.city || 'Pokhara'),
    [sending, send] = useState(false)
  useEffect(() => {
    if (profile.city) set(profile.city)
  }, [profile])
  if (!store.ready || sending) return <main className="page">Preparing your order…</main>
  if (!cart.length) return <Empty>Add flowers before checking out.</Empty>
  function submit(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    const id = store.checkout({ ...data, city })
    if (id) {
      send(true)
      router.replace('/confirmation/?id=' + id)
    }
  }
  return (
    <main className="page">
      <h1>Checkout</h1>
      <p>Local demo only. Use sample details. No payment or delivery will take place.</p>
      <form className="columns" onSubmit={submit}>
        <div className="formgrid">
          <h3>Your details</h3>
          <ContactFields profile={profile} />
          <h3>Delivery</h3>
          <Field name="recipient" label="Recipient name" />
          <Field name="recipientPhone" label="Recipient phone" type="tel" />
          <Select label="City" options={Object.keys(zones)} value={city} set={set} />
          <Field name="area" label="Delivery area" />
          <Field name="address" label="Street & house" />
          <Field optional name="landmark" label="Landmark (optional)" />
          <Field name="date" type="date" min={day()} label="Delivery date" />
          <label>
            Time slot
            <select name="slot">
              {['9 am – noon', 'Noon – 3 pm', '3 – 6 pm'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Gift message
            <textarea maxLength="240" name="message" />
          </label>
          <label>
            Order instructions
            <textarea name="instructions" maxLength="400" />
          </label>
          <label>
            <input type="checkbox" name="anonymous" /> Hide sender on the gift
          </label>
        </div>
        <div className="checkoutBill stack">
          <h3>Your flowers</h3>
          {cart.map((l) => (
            <div key={l.id}>
              <div className="row">
                {l.qty} × {l.design.name}
                <b>{money(price(l.design, settings).total * l.qty)}</b>
              </div>
              <Parts d={l.design} />
            </div>
          ))}
          <Bill bill={totals(cart, city, coupon, settings)} />
          <h3>Demo payment</h3>
          {['eSewa', 'Khalti', 'Cash on delivery', 'Bank transfer'].map((x, i) => (
            <label key={x}>
              <input name="payment" type="radio" value={x} defaultChecked={!i} /> {x} · Demo
            </label>
          ))}
          <Action type="submit">Place demo order</Action>
        </div>
      </form>
    </main>
  )
}
export function Ticket({ order: o, florist = false }) {
  const { orders, put } = useShop(),
    a = o.delivery
  function status(next) {
    put({ orders: orders.map((x) => (x.id === o.id ? { ...x, status: next } : x)) })
  }
  return (
    <article className="ticket">
      <div className="row">
        <h3>{o.id}</h3>
        <strong>{o.status}</strong>
      </div>
      {o.lines.map(({ id, design: d, qty }) => (
        <div key={id} className="ticketLine">
          <Preview d={d} tools />
          <div>
            <h3>
              {qty} × {d.name}
            </h3>
            <p>{d.stems.length} stems per piece</p>
            <Parts d={d} />
            <p>{money(d.breakdown.total * qty)}</p>
          </div>
        </div>
      ))}
      <div className="columns">
        <div>
          <h3>Delivery to {a.recipient}</h3>
          <p>
            {a.recipientPhone}
            <br />
            {a.address}, {a.area}, {a.city}
            <br />
            {a.landmark}
          </p>
          <p>
            {a.date} · {a.slot}
          </p>
          <p>{a.anonymous ? 'Anonymous gift' : 'From ' + a.customer}</p>
          {a.message && <blockquote>“{a.message}”</blockquote>}
          <p>{a.instructions}</p>
          {florist && (
            <p>
              Customer · {a.customer}, {a.phone}, {a.email}
            </p>
          )}
        </div>
        <div>
          <Bill bill={o.bill} />
          <p>{a.payment} · Demo only</p>
        </div>
      </div>
      {o.status !== 'Declined' && (
        <ol className="timeline">
          {statuses.slice(0, -1).map((s, i) => (
            <li key={s} className={i <= statuses.indexOf(o.status) ? 'active' : ''}>
              {s}
            </li>
          ))}
        </ol>
      )}
      {florist && (
        <div className="actions">
          {o.status === 'New' ? (
            <>
              <Action onClick={() => status('Accepted')}>Accept request</Action>
              <button onClick={() => status('Declined')}>Decline request</button>
            </>
          ) : (
            ['Accepted', 'Preparing', 'Ready for delivery'].includes(o.status) && (
              <Action onClick={() => status(statuses[statuses.indexOf(o.status) + 1])}>
                Mark as {statuses[statuses.indexOf(o.status) + 1].toLowerCase()}
              </Action>
            )
          )}
          <button onClick={() => window.print()}>
            <Printer /> Print preparation list
          </button>
        </div>
      )}
    </article>
  )
}
export function Orders({ confirmation = false }) {
  const orders = useShop((s) => s.orders),
    [id, set] = useState(null)
  useEffect(() => set(new URLSearchParams(location.search).get('id')), [])
  const list = confirmation ? orders.filter((o) => (id ? o.id === id : o === orders[0])) : orders
  return (
    <main className="page">
      <h1>{confirmation ? 'Your demo order' : 'Order history'}</h1>
      <p>Stored only in this browser. No real order was submitted.</p>
      {list.length ? (
        list.map((o) => <Ticket order={o} key={o.id} />)
      ) : (
        <Empty>No local orders yet.</Empty>
      )}
      {confirmation && <Action href="/florist/">View florist demo</Action>}
    </main>
  )
}
