'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import css from '../styles/story.module.css'
import { bouquets, recipe } from '../data/bouquets'
import { byId, colors } from '../data/flowers'
import { cards, finishes, ribbons, wraps } from '../data/options'
import { compose, groups } from '../engine/design'
import { ink } from '../engine/lettering'
import { money, price } from '../services/pricing'
import { editDesign } from './shop/Products'
import { Action, Swatches } from './shared'
import Preview, { first, warm } from './Preview'
// Name, heading and the scroll position at which everything the step adds is in place.
const steps = [
  ['Stems', 'Choose every stem.', 0.04],
  ['Colours', 'Find your colours.', 0.462],
  ['Paper', 'Make it yours.', 0.745],
  ['Card', 'Give something personal.', 0.985],
]
// One colour for each kind of stem, in the order the bouquet lists them, and a ground to match.
const looks = [
  ['Coral and rose', ['Rose', 'Coral', 'Rose', 'Blush', 'Blush'], '#efe0d9'],
  ['Blush and cream', ['White', 'Blush', 'Cream', 'Blush', 'White'], '#f0e6da'],
  ['Peach and ivory', ['Peach', 'White', 'Peach', 'Blush', 'White'], '#f2e2d2'],
  ['Wine and red', ['Red', 'Wine', 'Wine', 'Rose', 'Blush'], '#ecdad8'],
]
const papers = [1, 2, 5, 7],
  ties = [1, 2, 3, 5]
const kind = (s) => s.flower + s.color
const photo = (flower, color) => '/images/blooms/' + flower + '-' + color.toLowerCase() + '.webp'
// The pictures wait for the visitor to do something, so they never hold up the opening picture.
function Bloom({ flower, color, on }) {
  return <img alt="" width="192" height="192" src={on ? photo(flower, color) : undefined} />
}
// The scroll story of the home page. Each step is also a working control for the bouquet beside it.
export default function Assembly({ progress }) {
  const root = useRef(),
    router = useRouter()
  const [step, show] = useState(0),
    [look, paint] = useState(0),
    [chosen, call] = useState(0),
    [wrapping, set] = useState({}),
    [card, write] = useState(''),
    [touched, touch] = useState(false),
    [awake, wake] = useState(false)
  const base = useMemo(() => {
    const d = recipe(bouquets[4])
    // A rose takes the middle, so the story opens with one.
    ;[d.stems[0], d.stems[1]] = [d.stems[1], d.stems[0]]
    return compose(d)
  }, [])
  const kinds = useMemo(() => groups(base).map(kind), [base])
  const stems = useMemo(
    () => base.stems.map((s) => ({ ...s, color: looks[look][1][kinds.indexOf(kind(s))] })),
    [base, kinds, look],
  )
  const d = useMemo(
    () => ({ ...base, stems, cardColor: cards[0], ...wrapping, card: card.trim() && card }),
    [base, stems, wrapping, card],
  )
  const rows = groups(d),
    bill = price(d),
    // The stem of that kind nearest to the middle steps forward.
    lead = useMemo(() => {
      const off = (s) => Math.hypot(s.position[0], s.position[2])
      return base.stems
        .filter((s) => kind(s) === kinds[chosen])
        .reduce((a, s) => (off(s) < off(a) ? s : a)).id
    }, [base, kinds, chosen])
  useEffect(() => {
    let here = true
    first().then(() => here && wake(true))
    return () => (here = false)
  }, [])
  useEffect(() => {
    progress.show = show
    // Without motion the section is one screen tall. It opens on the finished bouquet, and the
    // controls switch between the steps instead of the scroll.
    if (calm()) progress.current = 1
    return () => delete progress.show
  }, [progress])
  const calm = () => root.current.offsetHeight - innerHeight < 60
  function pose(at) {
    if (!calm()) return
    progress.current = at
    progress.draw?.()
  }
  function go(i) {
    const el = root.current
    pose(steps[i][2])
    if (calm()) return show(i)
    const top = el.getBoundingClientRect().top + scrollY
    scrollTo({ top: top + steps[i][2] * (el.offsetHeight - innerHeight), behavior: 'smooth' })
  }
  const change = (act, value) => {
    act(value)
    touch(true)
  }
  const finish = (patch) => change(set, { ...wrapping, ...patch })
  const cost = (patch) => {
    const { costs } = price({ ...d, ...patch })
    return money(patch.wrap ? costs.Wrapping : costs.Ribbon)
  }
  const panel = (i) => ({
    role: 'group',
    'aria-label': steps[i][0],
    className: css.panel,
    inert: step !== i,
  })
  return (
    <section
      ref={root}
      className={'assemble ' + css.story}
      id="arrange"
      style={{ '--ground': looks[look][2] }}
    >
      <div className={'pin ' + css.stage}>
        <div className={css.words}>
          <h2 key={step}>{steps[step][1]}</h2>
          <div className={css.steps}>
            {steps.map(([name], i) => (
              <button
                key={name}
                aria-current={step === i ? 'step' : undefined}
                onClick={() => go(i)}
              >
                {name}
              </button>
            ))}
            <i aria-hidden="true" />
          </div>
          {touched ? (
            <Action onClick={() => editDesign({ ...d, card: card.trim() }, router)}>
              Finish this bouquet
            </Action>
          ) : (
            <Action href="/builder/">Create your bouquet</Action>
          )}
        </div>
        <Preview d={d} mode="assembly" progress={progress} lead={lead} />
        <div className={css.table}>
          <div className={css.panels}>
            <div {...panel(0)}>
              {rows.map((s, i) => (
                <button
                  key={kinds[i]}
                  className={css.row}
                  aria-pressed={chosen === i}
                  onClick={() => {
                    call(i)
                    pose(steps[0][2])
                  }}
                >
                  <Bloom flower={s.flower} color={s.color} on={awake} />
                  <span>
                    <b>{byId[s.flower].name}</b>
                    <small>
                      {s.count} in {s.color.toLowerCase()}
                    </small>
                  </span>
                  <span className={css.cost}>{money(s.count * byId[s.flower].price)}</span>
                </button>
              ))}
            </div>
            <div {...panel(1)}>
              {looks.map(([name, tints], i) => (
                <button
                  key={name}
                  className={css.row + ' ' + css.look}
                  aria-pressed={look === i}
                  onClick={() => change(paint, i)}
                >
                  <span className={css.bunch}>
                    {[1, 0, 2].map((k) => (
                      <Bloom key={k} flower={base.stems[k].flower} color={tints[k]} on={awake} />
                    ))}
                  </span>
                  <b>{name}</b>
                </button>
              ))}
            </div>
            <div {...panel(2)}>
              <div className={css.kinds}>
                {papers.map((wrap) => (
                  <button
                    key={wrap}
                    className={css.row}
                    aria-pressed={d.wrap === wrap}
                    onPointerEnter={() => warm({ ...d, wrap })}
                    onClick={() => finish({ wrap })}
                  >
                    <b>{wraps[wrap]}</b>
                    <span className={css.cost}>{cost({ wrap })}</span>
                  </button>
                ))}
              </div>
              <Swatches
                options={finishes}
                value={d.wrapColor}
                set={(wrapColor) => finish({ wrapColor })}
              />
            </div>
            <div {...panel(3)}>
              <div className={css.ties} role="group" aria-label="Ribbon">
                <span className={css.label}>Ribbon</span>
                {ties.map((ribbon) => (
                  <button
                    key={ribbon}
                    aria-pressed={d.ribbon === ribbon}
                    onPointerEnter={() => warm({ ...d, ribbon })}
                    onClick={() => finish({ ribbon })}
                  >
                    {ribbons[ribbon]}
                  </button>
                ))}
              </div>
              <Swatches
                options={finishes}
                value={d.ribbonColor}
                set={(ribbonColor) => finish({ ribbonColor })}
              />
              <div className={css.papers} role="group" aria-label="Card colour">
                <span className={css.label}>Card</span>
                <Swatches
                  options={cards}
                  value={d.cardColor}
                  set={(cardColor) => finish({ cardColor })}
                />
              </div>
              <textarea
                className={css.card}
                style={{ background: colors[d.cardColor], color: ink(d.cardColor) }}
                aria-label="Message on the card"
                placeholder="Write the card"
                maxLength={120}
                rows={3}
                value={card}
                onChange={(e) => change(write, e.target.value)}
              />
            </div>
          </div>
          <p className={css.total}>
            <span>
              {d.stems.length} stems, {bill.size.toLowerCase()} size
            </span>
            <output>{money(bill.total)}</output>
          </p>
        </div>
      </div>
    </section>
  )
}
