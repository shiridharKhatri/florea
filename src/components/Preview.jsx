'use client'
import dynamic from 'next/dynamic'
import { Component, useState, useEffect, useRef } from 'react'
import { byId, colors } from '../data/flowers'
import { studios } from '../data/options'
import { getPreview } from '../services/previews'
import { bouquets } from '../data/bouquets'
import { useShop } from '../stores/shop'
import { Download, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
const Drawn = dynamic(() => import('./Drawn'), {
  ssr: false,
  loading: () => <div className="still" />,
})
// Kept by hand: a lazy component waits 300 ms before it appears, even when it is already loaded.
let scene
const load = async () => (scene ??= await import('../three/Scene'))
// Fetches the 3D code and the models of a design before they are needed.
export function warm(d) {
  if (navigator.connection?.saveData) return
  load()
    .then(({ preload }) => preload(d))
    .catch(() => {})
}
// Resolves once the visitor does anything, so a page that is only being opened stays light.
let used
export const first = () =>
  (used ??= new Promise((done) => {
    const signs = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'scroll', 'keydown']
    const go = () => {
      signs.forEach((k) => removeEventListener(k, go))
      window.requestIdleCallback ? requestIdleCallback(done, { timeout: 500 }) : setTimeout(done)
    }
    signs.forEach((k) => addEventListener(k, go, { passive: true }))
  }))
// Finished scenes are kept and only paused off screen. Browsers allow a limited number of 3D
// contexts, so past this many the one that has been out of sight longest makes room.
const KEEP = 4,
  kept = []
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
// Catalogue bouquets and single loose stems have their own photograph.
const photograph = (d) =>
  bouquets.find((p) => p.id === d.id) ||
  (d.stems.length === 1 && !d.wrap && byId[d.stems[0].flower])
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
  const item = photograph(d)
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
  const [Scene, build] = useState(null),
    [visible, show] = useState(false),
    [ready, done] = useState(false),
    [fallback, fail] = useState(false),
    [retry, setRetry] = useState(0),
    losses = useRef(0)
  useEffect(() => {
    supported ??= !!document.createElement('canvas').getContext('webgl2')
    if (!supported) fail(true)
    const own = { visible: false, close: () => (build(null), done(false)) }
    let near = false,
      seen = false,
      awake = false,
      on = true
    const open = () => {
      if (!supported) return
      const at = kept.indexOf(own)
      if (at >= 0) kept.splice(at, 1)
      kept.push(own)
      const mount = () => on && kept.includes(own) && build(() => scene.default)
      scene ? mount() : load().then(mount, () => fail(true))
      if (kept.length > KEEP) {
        const spare = kept.findIndex((k) => !k.visible)
        if (spare >= 0 && kept[spare] !== own) kept.splice(spare, 1)[0].close()
      }
    }
    const update = () => {
      own.visible = seen && !document.hidden
      show(own.visible)
      if (own.visible || (near && awake && !kept.includes(own))) open()
    }
    const sight = new IntersectionObserver(([e]) => ((seen = e.isIntersecting), update())),
      ahead = new IntersectionObserver(([e]) => ((near = e.isIntersecting), update()), {
        rootMargin: '130% 0px',
      })
    sight.observe(root.current)
    ahead.observe(root.current)
    document.addEventListener('visibilitychange', update)
    first().then(() => {
      if (!on || !supported) return
      awake = true
      warm(d)
      update()
    })
    return () => {
      on = false
      sight.disconnect()
      ahead.disconnect()
      document.removeEventListener('visibilitychange', update)
      if (kept.includes(own)) kept.splice(kept.indexOf(own), 1)
    }
  }, [])
  // A lost graphics context, after sleep for example, is rebuilt before the photo takes over.
  function lost() {
    done(false)
    if (losses.current++ > 1) return fail(true)
    setTimeout(() => setRetry((n) => n + 1), 300)
  }
  const bg =
    studios[studio] ||
    'color-mix(in srgb,' + (colors[d.stems[0]?.color] || '#efccca') + ' 17%, #f7f3ed)'
  // The photograph holds the place of a bouquet that has one until its 3D view is drawn.
  const photo = !props.onPick && ['product', 'hero'].includes(mode) && photograph(d)
  return (
    <div
      ref={root}
      role="group"
      className={'preview ' + mode + (ready ? ' ready' : '')}
      style={{ background: mode === 'product' ? bg : 'transparent' }}
      aria-label={d.name + ' preview'}
    >
      {fallback ? (
        <>
          <Still d={d} />
          <button
            className="retry"
            onClick={() => {
              losses.current = 0
              fail(false)
              setRetry(retry + 1)
            }}
          >
            Still preview · Retry 3D
          </button>
        </>
      ) : (
        <>
          {photo && <Still d={d} />}
          {Scene && (
            <Boundary key={retry} fail={() => fail(true)}>
              <Scene
                {...props}
                d={d}
                controls={ref}
                studio={studio}
                mode={mode}
                visible={visible}
                ready={ready}
                onReady={done}
                onFail={lost}
              />
            </Boundary>
          )}
        </>
      )}
      {tools && !fallback && <Tools controls={ref} name={d.name} />}
    </div>
  )
}
