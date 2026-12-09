import { useEffect, useRef } from 'react'
import { useMotionOk } from '../lib/prefs'

/** Typed cycling line. The wrapper carries the full sentence for screen readers; animated text is aria-hidden. */
export default function TypedLine({ phrases }: { phrases: string[] }) {
  const text = useRef<HTMLSpanElement>(null)
  const ok = useMotionOk()

  useEffect(() => {
    const el = text.current
    if (!el) return
    if (!ok) { el.textContent = phrases[0]; return }
    let live = true
    let timer = 0
    let i = 0
    let n = 0
    let dir = 1
    const tick = () => {
      if (!live) return
      const p = phrases[i]
      n += dir
      el.textContent = p.slice(0, n)
      let wait = dir === 1 ? 70 + Math.random() * 60 : 35
      if (dir === 1 && n === p.length) { dir = -1; wait = 1600 }
      else if (dir === -1 && n === 0) { dir = 1; i = (i + 1) % phrases.length; wait = 350 }
      timer = window.setTimeout(tick, wait)
    }
    tick()
    return () => { live = false; clearTimeout(timer) }
  }, [ok, phrases])

  return (
    <div className="hero-typed" aria-label={phrases.join(', ')}>
      <span className="visually-hidden">{phrases.join(', ')}</span>
      <span aria-hidden="true">&gt; </span>
      <span className="typed-text" ref={text} aria-hidden="true">{phrases[0]}</span>
      <span className={`cursor ${ok ? '' : 'cursor-still'}`} aria-hidden="true">_</span>
    </div>
  )
}
