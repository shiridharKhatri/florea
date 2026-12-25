import { useEffect } from 'react'
const signs = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown']
// GSAP and Lenis only matter once the page moves. They load after the first picture has been drawn,
// or straight away when the visitor starts to scroll.
export function useStory(root, assembly, macro, step) {
  useEffect(() => {
    let stop, gone, begun, idle
    const begin = () => {
      if (begun) return
      begun = true
      quiet()
      import('./story')
        .then(({ start }) => {
          if (!gone) stop = start(root, assembly, macro, step)
        })
        // Without the animations the page still reads from top to bottom.
        .catch(() => root.current?.querySelector('.railRoom').style.setProperty('height', 0))
    }
    const settle = () => {
      idle = window.requestIdleCallback
        ? requestIdleCallback(begin, { timeout: 1500 })
        : setTimeout(begin, 300)
    }
    const quiet = () => {
      signs.forEach((name) => removeEventListener(name, begin))
      removeEventListener('load', settle)
      window.cancelIdleCallback ? cancelIdleCallback(idle) : clearTimeout(idle)
    }
    signs.forEach((name) => addEventListener(name, begin, { passive: true }))
    // A page restored halfway down needs its measurements at once.
    if (scrollY > 0) begin()
    else if (document.readyState === 'complete') settle()
    else addEventListener('load', settle)
    return () => {
      gone = true
      quiet()
      stop?.()
    }
  }, [])
}
