import { useEffect, useRef } from 'react'
import { animate, svg } from '../lib/anime'
import { useMotionOk } from '../lib/prefs'
import { onFrame } from '../lib/scrollState'
import { yarnState } from '../lib/yarnState'
import { loop, smooth, type Pt } from '../lib/threadPath'
import { LOOSE_END, LOOSE_POINTS, LOOSE_RADIUS, pxPerUnit, worldToPage } from '../lib/yarnAnchor'

const SECTIONS = ['about', 'work', 'projects', 'off-the-clock', 'contact']

/** One pink thread, drawn by scroll, from the ball's loose strand down every section to the footer swatch. */
export default function Thread() {
  const root = useRef<SVGSVGElement>(null)
  const main = useRef<SVGPathElement>(null)
  const stub = useRef<SVGPathElement>(null)
  const bead = useRef<SVGCircleElement>(null)
  const ok = useMotionOk()

  useEffect(() => {
    const svgEl = root.current, path = main.current, stubEl = stub.current, dot = bead.current
    const site = document.querySelector<HTMLElement>('.site')
    if (!svgEl || !path || !stubEl || !dot || !site) return

    let len = 1
    let lookup: { y: number; l: number }[] = []
    let pts2: { x: number; y: number }[] = []
    let anim: ReturnType<typeof animate> | null = null
    let swatchKnit = false
    let heroBottomY = 0
    let timer = 0
    let dead = false

    const build = () => {
      if (dead) return
      // the svg is absolutely positioned but still counts toward scrollHeight: collapse it before measuring
      svgEl.style.width = '0px'; svgEl.style.height = '0px'
      const W = site.clientWidth
      const H = site.scrollHeight
      const sx = window.scrollX, sy = window.scrollY
      const mobile = W < 640
      const edge = Math.max(10, W * (mobile ? 0.03 : 0.036))
      const A = mobile ? 14 : Math.min(76, W * 0.055)
      const stage = document.getElementById('yarn-stage')!.getBoundingClientRect()
      const off = site.getBoundingClientRect()
      const rel = (p: Pt): Pt => ({ x: p.x - (off.left + sx), y: p.y - (off.top + sy) })
      const toPage = (p: [number, number, number]) => rel(worldToPage(stage, sx, sy, p))

      const ppu = pxPerUnit(stage)
      svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`)
      svgEl.style.width = `${W}px`; svgEl.style.height = `${H}px`
      const sw = Math.max(2, LOOSE_RADIUS * 2 * ppu)
      path.style.strokeWidth = String(sw); stubEl.style.strokeWidth = String(sw)
      dot.setAttribute('r', String(sw * 1.7))

      // stub (poster fallback): from the poster ball's edge to the loose end
      const pts3 = LOOSE_POINTS.map(toPage)
      stubEl.setAttribute('d', smooth(pts3))

      const E = toPage(LOOSE_END)
      heroBottomY = document.querySelector('.hero')!.getBoundingClientRect().bottom - off.top
      const heroBottom = document.querySelector('.hero')!.getBoundingClientRect().bottom - off.top
      const pts: Pt[] = [E, { x: E.x + W * 0.1, y: E.y + 90 }, { x: W - edge - A * 0.2, y: heroBottom * 0.9 }, { x: W - edge, y: heroBottom + 40 }]
      let prevSide: 1 | -1 = 1 // 1 = right edge
      SECTIONS.forEach((id, i) => {
        const el = document.getElementById(id)
        if (!el) return
        const r = el.getBoundingClientRect()
        const top = r.top - off.top, bottom = r.bottom - off.top, h = bottom - top
        const side: 1 | -1 = i % 2 === 0 ? 1 : -1
        const x = side === 1 ? W - edge : edge
        const padTop = Math.min(138, Math.max(74, W * 0.09))
        if (i > 0 || side !== prevSide) {
          // cross the empty gap above this section
          const px = prevSide === 1 ? W - edge : edge
          pts.push({ x: px, y: top + padTop * 0.1 }, { x: (px + x) / 2, y: top + padTop * 0.55 }, { x, y: top + padTop * 0.95 })
        }
        const loopY = top + padTop + (h - padTop) * (id === 'contact' ? 0.28 : 0.46)
        pts.push({ x, y: top + padTop + (h - padTop) * 0.12 })
        loop(x, loopY, (side === 1 ? -1 : 1), A * 0.5).forEach((p) => pts.push(p))
        if (id !== 'contact') pts.push({ x, y: bottom - 26 })
        prevSide = side
      })
      // end at the swatch hook
      const sw2 = document.querySelector('.swatch')?.getBoundingClientRect()
      if (sw2) pts.push({ x: sw2.left - off.left + (143 / 175) * sw2.width, y: sw2.top - off.top + 2 })

      path.setAttribute('d', smooth(pts))
      len = path.getTotalLength()
      // y→length table so the thread head tracks what is on screen
      lookup = []
      pts2 = []
      let best = -Infinity
      const N = 400
      for (let i = 0; i <= N; i++) {
        const l = (i / N) * len, p = path.getPointAtLength(l)
        best = Math.max(best, p.y)
        lookup.push({ y: best, l })
        pts2.push({ x: p.x, y: p.y })
      }
      path.style.strokeDasharray = ''
      anim?.revert()
      const [drawable] = svg.createDrawable(path)
      anim = animate(drawable, { draw: ['0 0', '0 1'], ease: 'linear', duration: 1000, autoplay: false })
      update(true)
    }

    const lengthForY = (y: number) => {
      if (!lookup.length) return 0
      if (y <= lookup[0].y) return 0
      for (let i = 1; i < lookup.length; i++) if (lookup[i].y >= y) {
        const a = lookup[i - 1], b = lookup[i]
        const t = b.y === a.y ? 0 : (y - a.y) / (b.y - a.y)
        return a.l + (b.l - a.l) * t
      }
      return len
    }

    let shown = -1
    const update = (force = false) => {
      if (!anim) return
      const lScroll = lengthForY(window.scrollY + window.innerHeight * 0.72)
      // unravelled yarn flows down the thread: the bead runs ahead of the scroll while you hold the ball
      const lYarn = yarnState.u > 0.002 ? lengthForY(heroBottomY + window.innerHeight * 0.6 * yarnState.u) : 0
      const l = ok ? Math.max(lScroll, lYarn) : len
      const p = Math.min(1, Math.max(0, l / len))
      if (!force && Math.abs(p - shown) < 0.0004) return
      shown = p
      anim.seek(p * 1000)
      if (ok && p > 0.002 && p < 0.999) {
        const f = p * (pts2.length - 1), i0 = Math.floor(f), i1 = Math.min(pts2.length - 1, i0 + 1), k = f - i0
        const pt = { x: pts2[i0].x + (pts2[i1].x - pts2[i0].x) * k, y: pts2[i0].y + (pts2[i1].y - pts2[i0].y) * k }
        dot.style.opacity = '1'
        dot.setAttribute('transform', `translate(${pt.x} ${pt.y})`)
      } else dot.style.opacity = '0'
      const knit = p > 0.985 || !ok
      if (knit !== swatchKnit) { swatchKnit = knit; document.querySelector('.swatch')?.classList.toggle('is-knit', knit) }
    }

    const schedule = () => { if (dead) return; clearTimeout(timer); timer = window.setTimeout(build, 250) }
    const ro = new ResizeObserver(schedule)
    ro.observe(site)
    window.addEventListener('resize', schedule)
    document.fonts.ready.then(schedule)
    window.addEventListener('load', schedule, { once: true })
    const off = ok ? onFrame(() => update()) : () => {}
    if (!ok) update(true)

    return () => {
      dead = true; off(); ro.disconnect(); clearTimeout(timer)
      window.removeEventListener('resize', schedule); window.removeEventListener('load', schedule)
      anim?.revert()
    }
  }, [ok])

  return (
    <svg ref={root} className="thread" aria-hidden="true" focusable="false" preserveAspectRatio="none" fill="none">
      <path ref={stub} className="thread-stub" />
      <path ref={main} className="thread-main" />
      <circle ref={bead} className="thread-bead" r="4" />
    </svg>
  )
}
