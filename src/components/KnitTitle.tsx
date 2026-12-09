import { useEffect, useRef } from 'react'
import { useMotionOk } from '../lib/prefs'
import { onFrame, scroll } from '../lib/scrollState'

const ROWS = 19
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`
const ACC = hex('#F29CB7'), MAIN = hex('#F3EAD3'), BG = hex('#2F4A3F')

interface Stitch { x: number; y: number; r: number; lean: number; tone: number; hair: number }

/**
 * "MAKER BY NIGHT" is real text (kept in the DOM, readable, selectable). On top of it, knit stitches are
 * generated from the font's own glyph mask: a V per cell, knitted in row by row, and frogged back as you scroll away.
 */
export default function KnitTitle({ text }: { text: string }) {
  const wrap = useRef<HTMLSpanElement>(null)
  const txt = useRef<HTMLElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const count = useRef<HTMLElement>(null)
  const ok = useMotionOk()

  useEffect(() => {
    const wrapEl = wrap.current, t = txt.current, canvas = cv.current, label = count.current
    const hero = wrapEl?.closest('.hero') as HTMLElement | null
    if (!wrapEl || !t || !canvas || !label || !hero) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let dead = false
    let stitches: Stitch[] = []
    let cellW = 0, cellH = 0, rows = ROWS, dpr = 1
    let shown = -1, target = 0, built = false, done = false
    let start = 0, raf = 0, offFrame = () => {}

    const build = () => {
      if (dead) return
      const narrow = window.innerWidth < 600
      hero.classList.toggle('knit-off', narrow)
      if (narrow) { built = false; canvas.width = 0; return }
      const range = document.createRange(); range.selectNodeContents(t)
      const r = range.getBoundingClientRect(), w = wrapEl.getBoundingClientRect()
      if (!r.width) return
      const cs = getComputedStyle(t)
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.style.left = `${r.left - w.left}px`; canvas.style.top = `${r.top - w.top}px`
      canvas.style.width = `${r.width}px`; canvas.style.height = `${r.height}px`
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr)

      // glyph mask from the real font
      const m = document.createElement('canvas'); m.width = Math.ceil(r.width); m.height = Math.ceil(r.height)
      const mc = m.getContext('2d', { willReadFrequently: true })!
      mc.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      ;(mc as unknown as { letterSpacing: string }).letterSpacing = cs.letterSpacing
      mc.textBaseline = 'alphabetic'
      const asc = mc.measureText(text).fontBoundingBoxAscent
      mc.fillStyle = '#000'; mc.fillText(text, 0, asc)
      const px = mc.getImageData(0, 0, m.width, m.height).data
      const hit = (x: number, y: number) => x >= 0 && y >= 0 && x < m.width && y < m.height && px[(Math.floor(y) * m.width + Math.floor(x)) * 4 + 3] > 128

      let minY = m.height, maxY = 0
      for (let y = 0; y < m.height; y += 2) for (let x = 0; x < m.width; x += 4) if (hit(x, y)) { minY = Math.min(minY, y); maxY = Math.max(maxY, y) }
      if (maxY <= minY) return
      cellH = (maxY - minY) / ROWS; cellW = cellH * 0.92
      const cols = Math.ceil(m.width / cellW)
      stitches = []
      let seed = 7
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      for (let row = 0; row < ROWS; row++) for (let c = 0; c < cols; c++) {
        const x0 = c * cellW, y0 = minY + row * cellH
        let n = 0
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (hit(x0 + (a + 0.5) * cellW / 3, y0 + (b + 0.5) * cellH / 3)) n++
        if (n >= 5) stitches.push({ x: x0, y: y0, r: row, lean: (rnd() - 0.5) * 0.16, tone: rnd(), hair: rnd() })
      }
      rows = ROWS
      built = true; shown = -1
      draw(done ? target : 0)
    }

    const draw = (visibleRows: number) => {
      if (!built) return
      const rowsOn = Math.floor(visibleRows)
      if (rowsOn === shown) return
      shown = rowsOn
      label.textContent = `ROW ${String(Math.min(rows, rowsOn)).padStart(2, '0')} / ${rows}`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.lineCap = 'round'
      const lw = cellW * 0.44
      // knit from the bottom row up
      for (const s of stitches) {
        if (rows - 1 - s.r >= rowsOn) continue
        const contrast = false
        const base = contrast ? MAIN : ACC
        const lit = mix(base, MAIN, contrast ? 0.1 : 0.2 + s.tone * 0.18)
        const body = mix(base, BG, 0.04 + s.tone * 0.1)
        const shade = mix(base, BG, 0.62)
        const x = s.x, y = s.y, w = cellW, h = cellH
        const L: [number, number, number, number] = [x + w * (0.1 + s.lean), y + h * 0.02, x + w * 0.5, y + h * 1.02]
        const R: [number, number, number, number] = [x + w * (0.9 + s.lean), y + h * 0.02, x + w * 0.5, y + h * 1.02]
        for (const [pass, col, wd, off] of [[0, shade, lw * 1.32, 0], [1, body, lw, 0], [2, lit, lw * 0.3, -lw * 0.14]] as const) {
          void pass
          ctx.strokeStyle = col; ctx.lineWidth = wd
          ctx.beginPath(); ctx.moveTo(L[0] + off, L[1]); ctx.lineTo(L[2] + off * 0.4, L[3]); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(R[0] + off, R[1]); ctx.lineTo(R[2] + off * 0.4, R[3]); ctx.stroke()
        }
        if (s.hair > 0.62) { // a stray fibre
          ctx.strokeStyle = mix(base, MAIN, 0.5); ctx.globalAlpha = 0.55; ctx.lineWidth = Math.max(0.7, lw * 0.07)
          ctx.beginPath(); ctx.moveTo(x + w * (0.2 + s.tone * 0.6), y + h * 0.3); ctx.lineTo(x + w * (0.2 + s.tone * 0.6) + (s.lean * 80), y + h * 0.05); ctx.stroke()
          ctx.globalAlpha = 1
        }
      }
    }

    const tick = (t0: number) => {
      raf = 0
      if (!start) start = t0
      const k = Math.min(1, (t0 - start) / 1500)
      draw(k * ROWS)
      if (k < 1) raf = requestAnimationFrame(tick)
      else { done = true; target = ROWS; hero.classList.add('knit-done') }
    }

    const go = () => {
      build()
      if (!built) return
      if (!ok) { done = true; target = ROWS; draw(ROWS); hero.classList.add('knit-done'); return }
      hero.classList.add('knit-on')
      setTimeout(() => { if (!dead) raf = requestAnimationFrame(tick) }, 350)
      // frog the stitches back as the hero scrolls away: the knitting becomes the page thread
      offFrame = onFrame(() => {
        if (!done) return
        const v = Math.ceil(ROWS * (1 - 0.8 * scroll.heroProgress))
        if (v !== target) { target = v; draw(v) }
      })
    }

    let timer = 0
    const resize = () => { clearTimeout(timer); timer = window.setTimeout(() => { if (!dead) build() }, 200) }
    document.fonts.ready.then(() => { if (!dead) go() })
    window.addEventListener('resize', resize)
    return () => { dead = true; cancelAnimationFrame(raf); clearTimeout(timer); offFrame(); window.removeEventListener('resize', resize) }
  }, [ok, text])

  return (
    <span className="knit-line" ref={wrap}>
      <em ref={txt} className="knit-text">{text}</em>
      <canvas ref={cv} className="knit-canvas" aria-hidden="true" />
      <i ref={count} className="knit-count" aria-hidden="true" />
    </span>
  )
}
