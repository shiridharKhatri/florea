'use client'
import { useRef, useState, useMemo } from 'react'
import story from '../styles/story.module.css'
import { preload } from 'react-dom'
import Link from 'next/link'
import { ArrowDown, ArrowLeft, ArrowRight, Box, Image as ImageIcon } from 'lucide-react'
import { Action } from './shared'
import { useStory } from '../animations/home'
import { bouquets, recipe } from '../data/bouquets'
import { compose } from '../engine/design'
import { coverSet, coverSizes } from '../data/cover'
import { flowers } from '../data/flowers'
import { Card, Grid } from './shop/Products'
import { ProductService } from '../services/local'
import Preview from './Preview'
import { OccasionLinks, JournalLinks } from './Read'
function Hero() {
  const [index, choose] = useState(0),
    [live, toggle] = useState(false)
  const p = bouquets[[0, 4, 5][index]],
    d = useMemo(() => recipe(p), [p])
  function move(e) {
    if (e.pointerType !== 'mouse') return
    e.currentTarget.style.setProperty('--px', e.clientX / innerWidth - 0.5)
    e.currentTarget.style.setProperty('--py', e.clientY / innerHeight - 0.5)
  }
  return (
    <section className="opening" onPointerMove={move}>
      <div className="heroCopy">
        <h1>
          {[
            'Some feelings',
            <>
              <em>bloom</em> better
            </>,
            'than words.',
          ].map((line, i) => (
            <span className="line" key={i}>
              <span>{line}</span>
            </span>
          ))}
        </h1>
        <p>
          Thoughtfully arranged flowers for the
          <br className="wide" /> moments that matter.
        </p>
        <div className="actions">
          <Action href="/builder/">Create your bouquet</Action>
          <Link prefetch={false} className="textlink" href="/bouquets/">
            Explore the collection
          </Link>
        </div>
      </div>
      <div className={'portrait ' + (live ? 'live' : '')}>
        {live ? (
          <Preview d={d} mode="hero" />
        ) : (
          <button className="turn" aria-label="Turn bouquet in 3D" onClick={() => toggle(true)}>
            <picture key={index}>
              {index === 0 && (
                <source type="image/avif" srcSet={coverSet('avif')} sizes={coverSizes} />
              )}
              <img
                srcSet={index === 0 ? coverSet('webp') : undefined}
                sizes={index === 0 ? coverSizes : undefined}
                fetchPriority="high"
                src={index === 0 ? '/images/portrait-1254.webp' : p.gallery[0]}
                alt={p.name + ' hand-tied bouquet'}
              />
            </picture>
          </button>
        )}
        <button className="view3" onClick={() => toggle(!live)}>
          {live ? <ImageIcon /> : <Box />}
          {live ? 'View portrait' : 'View in 3D'}
        </button>
      </div>
      <div className="petals" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="baseline">
        <a className="scroll" href="#arrange">
          <ArrowDown />
          Scroll to discover
        </a>
        <div className="slides">
          <Link prefetch={false} href={ProductService.href(p)}>
            {p.name}
          </Link>
          <span>
            0{index + 1} <i /> 03
          </span>
          <button aria-label="Previous bouquet" onClick={() => choose((index + 2) % 3)}>
            <ArrowLeft />
          </button>
          <button aria-label="Next bouquet" onClick={() => choose((index + 1) % 3)}>
            <ArrowRight />
          </button>
        </div>
      </div>
    </section>
  )
}
export default function Home() {
  const root = useRef(),
    assembly = useRef(0),
    macro = useRef(0),
    [step, update] = useState(0)
  const d = useMemo(() => {
      const scene = recipe(bouquets[4])
      const list = scene.stems
      ;[list[0], list[1]] = [list[1], list[0]]
      return compose(scene)
    }, []),
    single = useMemo(() => ProductService.design(flowers[0]), [])
  useStory(root, assembly, macro, update)
  preload('/images/portrait-1254.avif', {
    as: 'image',
    type: 'image/avif',
    imageSrcSet: coverSet('avif'),
    imageSizes: coverSizes,
    fetchPriority: 'high',
  })
  return (
    <main ref={root}>
      <Hero />
      <section className="assemble" id="arrange">
        <div className="pin">
          <div>
            <h2 key={step}>
              {
                [
                  'Choose every stem.',
                  'Find your colours.',
                  'Make it yours.',
                  'Give something personal.',
                ][step]
              }
            </h2>
            <div aria-hidden="true" className={story.progress} />
            <Action href="/builder/">Create your bouquet</Action>
          </div>
          <Preview d={d} mode="assembly" progress={assembly} />
        </div>
      </section>
      <section className="featured">
        <div className="sectionTitle">
          <h2>
            By the <em>stem</em>
          </h2>
          <Link prefetch={false} className="textlink" href="/flowers/">
            All flowers
          </Link>
        </div>
        <div className="rail">
          {[4, 14, 0, 11, 3, 5, 18, 2].map((i) => (
            <Card key={i} p={flowers[i]} />
          ))}
        </div>
      </section>
      <div className="railRoom" />
      <section className="section occasionSection">
        <div className="sectionTitle">
          <h2>
            For every <em>occasion</em>
          </h2>
          <Link prefetch={false} className="textlink" href="/occasions/">
            All occasions
          </Link>
        </div>
        <OccasionLinks />
      </section>
      <section className="section">
        <div className="sectionTitle">
          <h2>Signature bouquets</h2>
          <Link prefetch={false} className="textlink" href="/bouquets/">
            Shop all
          </Link>
        </div>
        <Grid items={[0, 5, 8].map((i) => bouquets[i])} />
      </section>
      <section className="macroStory">
        <div className="pin">
          <Preview d={single} mode="macro" progress={macro} />
          <div>
            <h2>
              Inside a<br />
              <em>garden rose.</em>
            </h2>
            <p>
              Follow the folds from the wide guard petals to the tight spiral at the heart. As the
              centre opens, the shape changes from a cup to a rosette.
            </p>
            <Link prefetch={false} className="textlink" href="/flowers/garden-rose/">
              Meet the garden rose
            </Link>
          </div>
        </div>
      </section>
      <section className="section process">
        {['Choose your flowers.', 'Design your bouquet.', 'Send it to someone special.'].map(
          (s, i) => (
            <Link prefetch={false} key={s} href={['/shop/', '/builder/', '/delivery/'][i]}>
              <small>0{i + 1}</small>
              <h3>{s}</h3>
              <img
                alt=""
                loading="lazy"
                src={[flowers[14].thumbnail, bouquets[0].thumbnail, bouquets[4].thumbnail][i]}
              />
              <ArrowRight />
            </Link>
          ),
        )}
      </section>
      <section className="atelier reveal">
        <img
          src="/images/studio.webp"
          loading="lazy"
          alt="Florist tying a burgundy ribbon around peonies at the workbench"
        />
        <div>
          <h2>
            At the
            <br />
            <em>worktable</em>
          </h2>
          <p>
            We start with one remarkable stem. The next finds its place by colour, curve and the
            little pockets of air between petals.
          </p>
          <Action href="/about/">Our studio</Action>
        </div>
      </section>
      <section className="section">
        <div className="sectionTitle">
          <h2>Flower journal</h2>
          <Link prefetch={false} className="textlink" href="/journal/">
            Read all
          </Link>
        </div>
        <JournalLinks limit={3} />
      </section>
      <section className="finale">
        <picture>
          <source
            type="image/avif"
            srcSet={coverSet('avif')}
            sizes="(max-width: 740px) 75vw, 57vw"
          />
          <img alt="" loading="lazy" src="/images/portrait-1254.webp" />
        </picture>
        <h2>
          Who are you
          <br />
          <em>thinking of?</em>
        </h2>
        <Action href="/virtual-florist/">Ask the virtual florist</Action>
      </section>
    </main>
  )
}
