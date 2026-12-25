'use client'
import { useEffect, useState, useRef, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  Undo2,
  Redo2,
  Shuffle,
  Trash2,
  Copy,
  Share2,
  Bookmark,
  Plus,
  Minus,
  Search,
  Settings2,
  Move,
  Orbit,
  ChevronUp,
  SlidersHorizontal,
} from 'lucide-react'
import { useShop } from '../../stores/shop'
import { flowers, byId } from '../../data/flowers'
import { cards, wraps, ribbons, styles, finishes, accessories, studios } from '../../data/options'
import { blank, decode, encode, uid, groups, stem, stages } from '../../engine/design'
import { price, money, fees } from '../../services/pricing'
import { Select, Qty, Swatches, Action, Modal } from '../shared'
import { withPreview } from '../../services/previews'
import Preview, { warm } from '../Preview'
function Icon({ icon: I, label, ...props }) {
  return (
    <button aria-label={label} title={label} {...props}>
      <I />
    </button>
  )
}
function Library({ d, add, remove, settings }) {
  const [query, q] = useState(''),
    [category, c] = useState('All'),
    [color, k] = useState('Any'),
    [max, m] = useState(600),
    [filter, toggle] = useState(false)
  const list = flowers.filter(
    (f) =>
      (category === 'All' || f.category === category) &&
      f.name.toLowerCase().includes(query.toLowerCase()) &&
      (color === 'Any' || f.options.includes(color)) &&
      (settings.prices?.[f.id] ?? f.price) <= max,
  )
  return (
    <>
      <div className="searchbar">
        <label className="search">
          <Search />
          <input
            value={query}
            type="search"
            onChange={(e) => q(e.target.value)}
            placeholder="Find a flower"
            aria-label="Find a flower"
          />
        </label>
        <Icon label="Filter flowers" icon={SlidersHorizontal} onClick={() => toggle(!filter)} />
      </div>
      {filter && (
        <div className="row">
          <Select
            label="Colour"
            value={color}
            set={k}
            options={['Any', ...new Set(flowers.flatMap((f) => f.options))]}
          />
          <label>
            Up to {money(max)}
            <input
              type="range"
              min={80}
              max={Math.max(600, ...Object.values(settings.prices || {}))}
              value={max}
              onChange={(e) => m(+e.target.value)}
            />
          </label>
        </div>
      )}
      <div className="choices cats">
        {['All', 'Focal', 'Secondary', 'Filler', 'Foliage'].map((x) => (
          <button key={x} aria-pressed={category === x} onClick={() => c(x)}>
            {x}
          </button>
        ))}
      </div>
      <div className="stemlist">
        {list.map((f) => {
          const selected = d.stems.filter((s) => s.flower === f.id),
            n = selected.length
          return (
            <div className="pick" key={f.id}>
              <button
                onPointerEnter={() => warm({ ...d, stems: [...d.stems, { flower: f.id }] })}
                onClick={() => add(f, color === 'Any' ? f.color : color)}
                aria-label={'Add ' + f.name}
              >
                <span>
                  <img alt="" src={f.thumbnail} />
                  <Plus />
                </span>
                {f.name}
                <small>{money(settings.prices?.[f.id] ?? f.price)}</small>
              </button>
              {n > 0 && (
                <Qty
                  label={f.name}
                  value={n}
                  set={(v) => (v < n ? remove(selected.at(-1).id) : add(f, selected.at(-1).color))}
                />
              )}
            </div>
          )
        })}
        {!list.length && <p>No matches. Try another colour.</p>}
      </div>
    </>
  )
}
function StemEditor({ s, change, remove }) {
  const f = byId[s.flower]
  return (
    <div className="stack editing">
      <div className="row">
        <h3>{f.name}</h3>
        <Icon icon={Trash2} label="Remove stem" onClick={() => remove(s.id)} />
      </div>
      <Swatches options={f.options} value={s.color} set={(color) => change({ color })} />
      <div className="row">
        <Select options={stages} label="Bloom" value={s.stage} set={(stage) => change({ stage })} />
        <Select
          options={['First', 'Second', 'Third']}
          label="Variation"
          value={s.variation}
          number
          set={(variation) => change({ variation })}
        />
      </div>
      {['Height', 'Across', 'Depth', 'Angle', 'Turn', 'Scale'].map((label, i) => {
        const key = i === 5 ? 'scale' : i < 3 ? 'position' : 'rotation',
          idx = [1, 0, 2, 0, 1][i]
        const limits = [
          [0.09, 0.48],
          [-0.39, 0.39],
          [-0.39, 0.39],
          [-1.5, 1.75],
          [0, 6.29],
          [0.65, 1.35],
        ][i]
        return (
          <label key={label}>
            {label}
            <input
              aria-label={label}
              type="range"
              min={limits[0]}
              max={limits[1]}
              step=".005"
              value={key === 'scale' ? s.scale : s[key][idx]}
              onChange={(e) =>
                change({
                  [key]:
                    key === 'scale'
                      ? +e.target.value
                      : s[key].map((v, j) => (idx === j ? +e.target.value : v)),
                  manual: true,
                })
              }
            />
          </label>
        )
      })}
      <button className="textlink" onClick={() => change({ manual: false }, true)}>
        Return to arrangement
      </button>
    </div>
  )
}
const tabs = ['Flowers', 'Design', 'Wrap', 'Extras', 'Review']
export default function Builder() {
  const store = useShop(),
    { ready, draft: d, change, undo, load, settings, notify } = store
  const [selected, pick] = useState(''),
    [manual, lock] = useState(false),
    [tab, go] = useState(0),
    [expanded, expand] = useState(false),
    [studio, light] = useState('Petal tint'),
    [quality, setQ] = useState('Auto'),
    [modal, show] = useState(''),
    [edit, setEdit] = useState(null)
  const start = useRef(false),
    controls = useRef()
  useEffect(() => {
    if (!ready || start.current) return
    start.current = true
    const id = new URLSearchParams(location.search).get('edit'),
      line = store.cart.find((l) => l.id === id)
    if (location.hash.startsWith('#design=')) {
      try {
        load({ ...decode(location.hash.slice(8)), id: uid(), loose: false, previewKey: undefined })
        history.replaceState(null, '', '/builder/')
      } catch (err) {
        notify('Invalid design link. Your last bouquet is still here.')
      }
    } else if (line) {
      setEdit(line)
      load({ ...line.design, loose: false })
    }
  }, [ready])
  if (!ready || !d) return <main className="empty">Opening the worktable…</main>
  const s = d.stems.find((x) => x.id === selected),
    bill = price(d, settings)
  function add(f, color) {
    const n = stem(f, d.stems.length, color)
    change({ stems: [...d.stems, n] }, true)
    pick(n.id)
  }
  function remove(id) {
    change({ stems: d.stems.filter((x) => x.id !== id) }, true)
    if (id === selected) pick('')
  }
  function patch(id, update, reflow = false) {
    const a = useShop.getState()
    a.change({ stems: a.draft.stems.map((x) => (x.id === id ? { ...x, ...update } : x)) }, reflow)
  }
  function select(id) {
    pick(id)
    go(1)
  }
  function switchTab(i) {
    go(i)
    expand(i !== 0)
  }
  async function share() {
    const url = location.origin + '/builder/#design=' + encode(d)
    try {
      await navigator.clipboard.writeText(url)
      notify('Design link copied, including your card.')
    } catch {
      show('Share design')
    }
  }
  const summary = (
    <div className="composition">
      {!!d.stems.length && (
        <label>
          Edit individual stem
          <select
            aria-label="Edit individual stem"
            value={s?.id || ''}
            onChange={(e) => select(e.target.value)}
          >
            <option disabled value="">
              Choose a stem
            </option>
            {d.stems.map((x, i) => (
              <option key={x.id} value={x.id}>
                {i + 1} · {x.color} {byId[x.flower].name}
              </option>
            ))}
          </select>
        </label>
      )}
      {groups(d).map((row) => (
        <div className="row" key={row.flower + row.color}>
          <button onClick={() => select(row.id)}>
            {row.color} {byId[row.flower].name}
          </button>
          <Qty
            value={row.count}
            label={row.flower}
            set={(v) => (v < row.count ? remove(row.id) : add(byId[row.flower], row.color))}
          />
        </div>
      ))}
    </div>
  )
  const customize = (
    <div className="stack">
      {tab <= 1 && (
        <>
          <Select
            label="Arrangement"
            value={d.style}
            options={styles}
            set={(style) => change({ style }, true)}
          />
          <div className="choices">
            <button
              onClick={() => {
                lock(false)
                change({ stems: d.stems.map((x) => ({ ...x, manual: false })) }, true)
              }}
            >
              <Orbit />
              Auto arrange
            </button>
            <button aria-pressed={manual} onClick={() => lock(!manual)}>
              <Move />
              Move stems
            </button>
          </div>
          {s ? (
            <StemEditor s={s} remove={remove} change={(v, reflow) => patch(s.id, v, reflow)} />
          ) : (
            <p>Select a flower to adjust its colour, bloom and position.</p>
          )}
          {summary}
        </>
      )}
      {tab === 2 && (
        <>
          {['wrap', 'ribbon'].map((key, i) => (
            <div className="stack" key={key}>
              <Select
                label={i ? 'Ribbon' : 'Wrapping'}
                number
                value={d[key]}
                options={i ? ribbons : wraps}
                set={(v) => change({ [key]: v })}
              />
              {d[key] > 0 && (
                <>
                  <small>{d[key + 'Color']}</small>
                  <Swatches
                    options={finishes}
                    value={d[key + 'Color']}
                    set={(v) => change({ [key + 'Color']: v })}
                  />
                </>
              )}
            </div>
          ))}
          <p>{bill.size} fit · The wrap resizes with the stems.</p>
        </>
      )}
      {tab === 3 && (
        <>
          <label>
            Greeting card · NPR 50
            <textarea
              maxLength={240}
              value={d.card}
              onChange={(e) => change({ card: e.target.value })}
              placeholder="Write a personal note"
            />
          </label>
          {d.card.trim() && (
            <div role="group" aria-label="Card colour">
              <small>{d.cardColor || cards[0]} card</small>
              <Swatches
                options={cards}
                value={d.cardColor || cards[0]}
                set={(cardColor) => change({ cardColor })}
              />
            </div>
          )}
          {Object.entries(accessories).map(([name, cost]) => (
            <label key={name} className="row">
              <span>
                <input
                  type="checkbox"
                  checked={d.extras.includes(name)}
                  onChange={(e) =>
                    change({
                      extras: e.target.checked
                        ? [...d.extras, name]
                        : d.extras.filter((x) => x !== name),
                    })
                  }
                />{' '}
                {name}
              </span>
              {money(cost)}
            </label>
          ))}
        </>
      )}
      {tab === 4 && (
        <>
          <label>
            Design name
            <input
              maxLength={60}
              value={d.name}
              onChange={(e) => change({ name: e.target.value })}
            />
          </label>
          {summary}
          <p>
            {wraps[d.wrap]} · {ribbons[d.ribbon]}
            <br />
            {d.extras.join(', ')}
          </p>
          {Object.entries(bill.costs).map(([k, v]) => (
            <div key={k} className="row">
              {k}
              <span>{money(v)}</span>
            </div>
          ))}
          <button className="textlink" onClick={() => show('Share design')}>
            Share design
          </button>
          <a className="textlink" href="/saved/">
            Saved designs
          </a>
        </>
      )}
    </div>
  )
  const library = <Library {...{ d, settings, add, remove }} />
  return (
    <main className={'builder ' + (expanded ? 'expanded' : '')}>
      <aside className="library">
        <h2>Choose stems</h2>
        {library}
      </aside>
      <section className="worktop">
        <Preview
          controls={controls}
          d={d}
          selected={selected}
          studio={studio}
          quality={quality}
          onPick={select}
          manual={manual}
          drag={(id, position) => patch(id, { position, manual: true })}
          tools
        />
        <div className="benchbar">
          <div className="toolgroup">
            <Icon icon={Undo2} label="Undo" disabled={!store.past.length} onClick={() => undo()} />
            <Icon
              icon={Redo2}
              label="Redo"
              disabled={!store.future.length}
              onClick={() => undo(false)}
            />
            <Icon
              icon={Shuffle}
              label="Randomise arrangement"
              onClick={() => change({ seed: d.seed + 11 }, true)}
            />
            <Icon
              icon={Trash2}
              label="Reset bouquet"
              onClick={() => {
                change(blank())
                pick('')
              }}
            />
          </div>
          <div className="toolgroup">
            <Icon
              icon={Settings2}
              label="Studio settings"
              onClick={() => show('Studio settings')}
            />
            <Icon
              icon={Copy}
              label="Duplicate bouquet"
              onClick={() => {
                const copy = { ...d, id: uid(), name: d.name + ' copy' }
                store.save(copy)
                load(copy)
                setEdit(null)
              }}
            />
            <Icon icon={Share2} label="Share bouquet" onClick={share} />
          </div>
        </div>
        <div className="count">
          {d.stems.length} {d.stems.length === 1 ? 'stem' : 'stems'} · {bill.size} ·{' '}
          {money(bill.total)}
        </div>
        {!d.stems.length && (
          <div className="start">
            <img src="/thumbnails/garden-rose.webp" alt="" />
            <h3>Choose your first stem</h3>
            <button className="textlink" onClick={() => add(flowers[0], 'Blush')}>
              Start with a garden rose
            </button>
          </div>
        )}
      </section>
      <aside className={'dock tab' + tab}>
        <div className="row desk">
          <h2>Your bouquet</h2>
          <small>{d.stems.length} / 50</small>
        </div>
        <div className="choices builderTabs">
          {tabs.map((x, i) => (
            <button aria-pressed={tab === i} key={x} onClick={() => switchTab(i)}>
              {x}
            </button>
          ))}
          <Icon icon={ChevronUp} label="Expand tray" onClick={() => expand(!expanded)} />
        </div>
        <div className="tray">
          {tab === 0 && <div className="mobileLibrary">{library}</div>}
          <div className={tab === 0 ? 'deskCustom' : ''}>{customize}</div>
        </div>
        <div className="purchase">
          <div className="row">
            <small>Demo · Arrange & wrap {money(bill.costs.Arranging + bill.costs.Wrapping)}</small>
            <strong key={bill.total}>{money(bill.total)}</strong>
          </div>
          <div className="row">
            <Icon
              icon={Bookmark}
              label="Save design"
              disabled={!d.stems.length}
              onClick={() => store.save(withPreview(d, controls))}
            />
            <Action
              disabled={!d.stems.length}
              onClick={() => {
                if (store.add(withPreview(d, controls), edit?.qty || 1, edit?.id)) {
                  setEdit(null)
                  history.replaceState(null, '', '/builder/')
                }
              }}
            >
              {edit ? 'Update bag' : 'Add to bag'}
            </Action>
          </div>
        </div>
      </aside>
      {modal && (
        <Modal title={modal} close={() => show('')}>
          <h2>{modal}</h2>
          {modal === 'Studio settings' ? (
            <div className="stack">
              <Select
                options={Object.keys(studios)}
                value={studio}
                label="Environment"
                set={light}
              />
              <Select
                options={['Auto', 'Low', 'Medium', 'High', 'Ultra']}
                label="Quality"
                value={quality}
                set={setQ}
              />
            </div>
          ) : (
            <>
              <p>This link includes your greeting card. Share only with people you trust.</p>
              <textarea
                aria-label="Design URL"
                readOnly
                onFocus={(e) => e.target.select()}
                value={location.origin + '/builder/#design=' + encode(d)}
              />
              <Action onClick={share}>Copy link</Action>
            </>
          )}
        </Modal>
      )}
    </main>
  )
}
