import { useEffect, useRef } from 'react'
import { useMotionOk } from '../lib/prefs'
import { onFrame, scroll } from '../lib/scrollState'

/** Seamless band. Base drift + scroll velocity change speed and direction. */
export default function Marquee() {
  const track = useRef<HTMLDivElement>(null)
  const ok = useMotionOk()
  useEffect(() => {
    const el = track.current
    if (!el || !ok) return
    let x = 0
    let seen = true
    const io = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting })
    io.observe(el)
    let dir = -1
    let unit = el.scrollWidth / 4
    const ro = new ResizeObserver(() => { unit = el.scrollWidth / 4 })
    ro.observe(el)
    const off = onFrame((dt) => {
      if (!seen) return
      const boost = Math.min(Math.abs(scroll.velocity) / 450, 5)
      if (Math.abs(scroll.velocity) > 80) dir = scroll.velocity > 0 ? -1 : 1
      x += dir * (60 + boost * 160) * dt
      if (x <= -unit) x += unit
      if (x > 0) x -= unit
      el.style.transform = `translate3d(${x}px,0,0)`
    })
    return () => { off(); io.disconnect(); ro.disconnect(); el.style.transform = '' }
  }, [ok])
  return (
    <div className="marquee" role="img" aria-label="Code, knit, crochet, draw">
      <div className="marquee-track" ref={track} aria-hidden="true">
        {[0, 1, 2, 3].map((i) => <span key={i}>CODE <b>✦</b> KNIT <b>✦</b> CROCHET <b>✦</b> DRAW <b>✦</b>&nbsp;</span>)}
      </div>
    </div>
  )
}
