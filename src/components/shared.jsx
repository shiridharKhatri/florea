'use client'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Minus, Plus, X, Heart } from 'lucide-react'
import { useShop } from '../stores/shop'
import { colors } from '../data/flowers'
export function Mark() {
  return (
    <svg
      viewBox="0 0 48 52"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      className="mark"
      aria-hidden="true"
    >
      {Array.from({ length: 7 }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + (i * 360) / 7 + ' 24 22)'}
          d="M24 22 C19 17 14 4 22 2 Q24 1 26 3 C35 4 29 18 24 22Z"
        />
      ))}
      <path d="M24 22 Q28 36 18 50 M22 45 Q10 45 7 37 Q17 38 22 45 M24 43 Q34 37 41 40 Q32 47 24 43" />
    </svg>
  )
}
export function Logo() {
  return (
    <Link prefetch={false} href="/" className="logo" aria-label="FLOREA home">
      <Mark />
      <img src="/wordmark.svg" alt="FLOREA" />
    </Link>
  )
}
export function Action({ href, children, className = '', ...rest }) {
  const C = href ? Link : 'button'
  return (
    <C
      {...(href ? { prefetch: false } : {})}
      className={'action ' + className}
      href={href}
      {...rest}
    >
      {children}
      <ArrowUpRight size={18} />
    </C>
  )
}
export function Qty({ value, set, label = 'quantity', min = 0 }) {
  return (
    <div className="qty">
      <button
        disabled={value <= min}
        aria-label={'Decrease ' + label}
        onClick={() => set(value - 1)}
      >
        <Minus />
      </button>
      <span>{value}</span>
      <button aria-label={'Increase ' + label} onClick={() => set(value + 1)}>
        <Plus />
      </button>
    </div>
  )
}
export function Wish({ id }) {
  const list = useShop((s) => s.wishlist),
    active = list.includes(id)
  return (
    <button
      className="heart"
      aria-label={active ? 'Remove from wishlist' : 'Add to wishlist'}
      aria-pressed={active}
      onClick={() => useShop.getState().wish(id)}
    >
      <Heart fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}
export function Swatches({ options, value, set }) {
  return (
    <div className="swatches">
      {options.map((c) => (
        <button
          key={c}
          aria-label={c}
          title={c}
          style={{ '--tint': colors[c] }}
          aria-pressed={c === value}
          onClick={() => set(c)}
        />
      ))}
    </div>
  )
}
export function Select({ options, value, set, label, number = false }) {
  return (
    <label>
      {label}
      <select
        aria-label={label || 'Sort by'}
        value={value}
        onChange={(e) => set(number ? +e.target.value : e.target.value)}
      >
        {options.map((o, i) => (
          <option key={o} value={number ? i : o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Modal({ children, close, drawer = false, title }) {
  const ref = useRef()
  useEffect(() => {
    const d = ref.current
    d.showModal()
    const last = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      d.close()
      document.body.style.overflow = last
    }
  }, [])
  return (
    <dialog
      aria-label={title}
      data-lenis-prevent
      className={drawer ? 'drawer' : ''}
      ref={ref}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="inside">
        <button className="close" onClick={close} aria-label="Close">
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}
export function Empty({ children, href = '/shop/', label = 'Explore flowers' }) {
  return (
    <div className="empty">
      <Mark />
      <h2>{children}</h2>
      <Action href={href}>{label}</Action>
    </div>
  )
}
export function Accordion({ rows }) {
  return (
    <div className="accordion">
      {rows.map(([q, a]) => (
        <details key={q}>
          <summary>
            {q}
            <Plus />
          </summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  )
}
