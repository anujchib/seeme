import { useEffect, useRef } from 'react'

const REDUCED = '(prefers-reduced-motion: reduce)'

// Loads Three.js after the page has painted, then draws the dots behind everything.
// <html data-dots="on|off"> tells the CSS whether they are running.
export default function DotField() {
  const holder = useRef(null)

  useEffect(() => {
    const root = document.documentElement
    const motion = window.matchMedia(REDUCED)
    let field = null
    let run = 0

    async function start() {
      const mine = ++run
      field?.destroy()
      field = null
      try {
        const { createDotField } = await import('../dots/field')
        if (mine !== run) return
        // A fresh canvas each time: a disposed one cannot be handed to a new renderer.
        const canvas = document.createElement('canvas')
        holder.current.replaceChildren(canvas)
        field = createDotField(canvas, { still: motion.matches })
        root.dataset.dots = 'on'
      } catch {
        if (mine === run) root.dataset.dots = 'off' // no WebGL: the page works without the dots
      }
    }

    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(start, { timeout: 1500 })
      : window.setTimeout(start, 200)
    motion.addEventListener('change', start)

    return () => {
      run++
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
      motion.removeEventListener('change', start)
      field?.destroy()
      delete root.dataset.dots
    }
  }, [])

  return <div ref={holder} className="dot-field" aria-hidden="true" />
}
