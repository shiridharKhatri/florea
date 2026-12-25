'use client'
import dynamic from 'next/dynamic'
import { Component, useState, useEffect, useRef } from 'react'
import { byId, colors } from '../data/flowers'
import { studios } from '../data/options'
import { getPreview } from '../services/previews'
import { bouquets } from '../data/bouquets'
import { useShop } from '../stores/shop'
import { Download, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
const Scene = dynamic(() => import('../three/Scene'), { ssr: false }),
  Drawn = dynamic(() => import('./Drawn'), { ssr: false })
class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.fail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
export function Still({ d, small = false }) {
  const [url, set] = useState('')
  useEffect(() => {
    let valid = true,
      src
    set('')
    if (small && d.previewKey)
      getPreview(d.previewKey)
        .then((blob) => {
          if (valid && blob) {
            src = URL.createObjectURL(blob)
            set(src)
          }
        })
        .catch(() => {})
    return () => {
      valid = false
      if (src) URL.revokeObjectURL(src)
    }
  }, [small, d.previewKey])
  // Catalogue bouquets and single loose stems have their own photograph.
  const item =
    bouquets.find((p) => p.id === d.id) ||
    (d.stems.length === 1 && !d.wrap && byId[d.stems[0].flower])
  if (url || item) return <img className="still" alt={d.name} src={url || item.thumbnail} />

  return d.stems.length ? <Drawn d={d} /> : <div className="still" />
}
export function download(ref, name) {
  const canvas = ref.current?.canvas
  if (!canvas) return useShop.getState().notify('Wait for the 3D preview to finish loading.')
  const link = document.createElement('a')
  link.href = canvas.toDataURL('image/png')
  link.download = name + '.png'
  link.click()
}
export function Tools({ controls, name }) {
  return (
    <div className="tools">
      {[
        [ZoomIn, 0.84, 'Zoom in'],
        [ZoomOut, 1.18, 'Zoom out'],
        [RotateCcw, 0, 'Reset camera'],
        [Download, 0, 'Download preview'],
      ].map(([Icon, val, label]) => (
        <button
          key={label}
          aria-label={label}
          title={label}
          onClick={() =>
            val
              ? controls.current?.zoom(val)
              : Icon === Download
                ? download(controls, name)
                : controls.current?.view()
          }
        >
          <Icon />
        </button>
      ))}
      <select
        aria-label="View angle"
        value=""
        onChange={(e) => controls.current?.view(e.target.value)}
      >
        <option value="" disabled>
          View
        </option>
        {['Front', 'Back', 'Top', 'Side'].map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </div>
  )
}
let supported
export default function Preview({
  d,
  studio = 'Petal tint',
  mode = 'product',
  tools = false,
  controls,
  ...props
}) {
  const local = useRef(),
    root = useRef(),
    ref = controls || local
  const [active, set] = useState(false),
    [fallback, fail] = useState(false),
    [retry, setRetry] = useState(0)
  useEffect(() => {
    supported ??= !!document.createElement('canvas').getContext('webgl2')
    if (!supported) fail(true)
    const io = new IntersectionObserver(([e]) => set(e.isIntersecting && !document.hidden), {
      rootMargin: mode === 'product' ? '80px' : '-1px',
    })
    const visible = () => {
      io.disconnect()
      io.observe(root.current)
    }
    visible()
    document.addEventListener('visibilitychange', visible)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', visible)
    }
  }, [])
  const bg =
    studios[studio] ||
    'color-mix(in srgb,' + (colors[d.stems[0]?.color] || '#efccca') + ' 17%, #f7f3ed)'
  return (
    <div
      ref={root}
      role="group"
      className={'preview ' + mode}
      style={{ background: mode === 'product' ? bg : 'transparent' }}
      aria-label={d.name + ' preview'}
    >
      {fallback ? (
        <>
          <Still d={d} />
          <button
            className="retry"
            onClick={() => {
              fail(false)
              setRetry(retry + 1)
            }}
          >
            Still preview · Retry 3D
          </button>
        </>
      ) : (
        active && (
          <Boundary key={retry} fail={() => fail(true)}>
            <Scene
              {...props}
              d={d}
              controls={ref}
              studio={studio}
              mode={mode}
              onFail={() => fail(true)}
            />
          </Boundary>
        )
      )}
      {tools && !fallback && <Tools controls={ref} name={d.name} />}
    </div>
  )
}
