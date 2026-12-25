import { useRef, useLayoutEffect } from 'react'
let tools
// Flip is only needed by someone who changes the layout, so it loads on the way to that button.
const load = () =>
  (tools ??= Promise.all([import('gsap'), import('gsap/Flip')]).then(
    ([{ default: gsap }, { Flip }]) => {
      gsap.registerPlugin(Flip)
      return Flip
    },
  ))
export function useGalleryFlip(layout) {
  const before = useRef(null)
  useLayoutEffect(() => {
    if (!before.current) return
    const { Flip, state } = before.current
    before.current = null
    const animation = Flip.from(state, {
      duration: 0.56,
      ease: 'power3.inOut',
      scale: true,
      simple: true,
    })
    return () => animation.kill()
  }, [layout])
  return {
    warm: () => load().catch(() => (tools = null)),
    capture: async () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      try {
        const Flip = await load()
        before.current = { Flip, state: Flip.getState('.grid .card') }
      } catch {
        // Without the animation the layout simply changes.
        tools = null
      }
    },
  }
}
