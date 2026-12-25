import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
// Scroll-driven parts of the home page. Loaded by home.js once the page has been drawn.
export function start(root, assembly, macro, step) {
  gsap.registerPlugin(ScrollTrigger)
  let lenis, tick, cleanup
  // ScrollTrigger keeps the place itself. The browser's own correction would be added on top.
  const page = document.documentElement,
    place = scrollY
  page.style.overflowAnchor = 'none'
  const media = gsap.matchMedia()
  // Runs again whenever a condition changes, so turning a tablet rebuilds every measurement.
  const when = {
    motion: '(prefers-reduced-motion: no-preference)',
    wide: '(min-width: 1080px)',
  }
  media.add(when, ({ conditions: { motion, wide } }) => {
    if (!motion) return
    if (matchMedia('(pointer:fine)').matches) {
      lenis = new Lenis({
        lerp: 0.12,
        anchors: true,
        // Never the 3D views. They pass under the pointer while the page moves, and the scroll would
        // switch between smoothed and plain each time.
        prevent: (el) => el.tagName === 'DIALOG',
      })
      tick = (t) => lenis.raf(t * 1000)
      lenis.on('scroll', ScrollTrigger.update)
      gsap.ticker.add(tick)
    }
    const ctx = gsap.context(() => {
      const follow = (target, obj) => {
        ScrollTrigger.create({
          trigger: target,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: ({ progress }) => {
            obj.current = progress
            root.current?.querySelector(target)?.style.setProperty('--story', progress)
            obj.draw?.()
            if (obj === assembly)
              step(progress < 0.22 ? 0 : progress < 0.48 ? 1 : progress < 0.77 ? 2 : 3)
          },
        })
      }
      follow('.assemble', assembly)
      const track = document.querySelector('.rail')
      if (matchMedia('(pointer:fine)').matches) {
        const cta = document.querySelector('.heroCopy .action')
        const tug = (e) => {
          const r = cta.getBoundingClientRect()
          gsap.to(cta, {
            x: (e.clientX - r.left - r.width / 2) * 0.065,
            y: (e.clientY - r.top - r.height / 2) * 0.13,
            duration: 0.32,
            overwrite: true,
          })
        }
        const release = () => gsap.to(cta, { x: 0, y: 0, duration: 0.4, overwrite: true })
        cta.addEventListener('pointermove', tug)
        cta.addEventListener('pointerleave', release)
        cleanup = () => {
          cta.removeEventListener('pointermove', tug)
          cta.removeEventListener('pointerleave', release)
          gsap.killTweensOf(cta)
        }
      }

      if (wide)
        gsap.to(track, {
          x: () => Math.min(0, innerWidth - track.scrollWidth - innerWidth * 0.06),
          ease: 'none',
          scrollTrigger: {
            trigger: '.featured',
            pin: true,
            scrub: 0.7,
            start: 'center center',
            invalidateOnRefresh: true,
            end: () => '+=' + Math.max(300, track.scrollWidth - innerWidth),
          },
        })
      // Measured after the pinned rail above it, which makes the page longer.
      follow('.macroStory', macro)
      gsap.utils.toArray('.reveal').forEach((el) =>
        gsap.from(el, {
          clipPath: 'inset(0 0 18% 0)',
          ease: 'power2.out',
          duration: 1.15,
          scrollTrigger: { trigger: el, start: 'top 92%' },
        }),
      )
      gsap.to('.atelier img', {
        yPercent: 8,
        ease: 'none',
        scrollTrigger: { trigger: '.atelier', scrub: true },
      })
    }, root)
    return () => {
      ctx.revert()
      cleanup?.()
      if (tick) gsap.ticker.remove(tick)
      lenis?.destroy()
    }
  })
  // The real pin is in place, so the room kept by the stylesheet can go without moving the page.
  root.current.querySelector('.railRoom').style.height = 0
  const refresh = () => ScrollTrigger.refresh()
  refresh()
  if (Math.abs(scrollY - place) > 2) scrollTo(0, place)
  document.fonts.ready.then(refresh)
  return () => {
    media.revert()
    page.style.overflowAnchor = ''
  }
}
