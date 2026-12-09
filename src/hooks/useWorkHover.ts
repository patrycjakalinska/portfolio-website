import { useEffect, type RefObject } from 'react'
import { useMotionOk } from '../lib/prefs'

const GLYPHS = '✦+*/<>_=-01'

/** Cursor-following preview + name scramble for the client work list (fine pointers only). */
export function useWorkHover(list: RefObject<HTMLElement | null>) {
  const ok = useMotionOk()
  useEffect(() => {
    const root = list.current
    if (!root || !ok || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const prev = root.querySelector<HTMLElement>('[data-preview]')
    if (!prev) return
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, active = false
    const step = () => {
      x += (tx - x) * 0.14
      y += (ty - y) * 0.14
      prev.style.transform = `translate3d(${x}px,${y}px,0) rotate(${((tx - x) * 0.05).toFixed(2)}deg)`
      raf = requestAnimationFrame(step)
    }
    const move = (e: PointerEvent) => {
      const r = root.getBoundingClientRect()
      tx = e.clientX - r.left + 24
      ty = e.clientY - r.top - 90
      if (!active) { active = true; x = tx; y = ty; prev.dataset.follow = 'on'; raf = requestAnimationFrame(step) }
    }
    const leave = () => { active = false; cancelAnimationFrame(raf); delete prev.dataset.follow; prev.style.transform = '' }
    const focus = () => leave()

    // scramble
    const timers = new Map<HTMLElement, number>()
    const scramble = (el: HTMLElement) => {
      const final = el.dataset.final ?? (el.dataset.final = el.textContent ?? '')
      cancelAnimationFrame(timers.get(el) ?? 0)
      const t0 = performance.now()
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / 450)
        el.textContent = final.split('').map((ch, i) => (ch === ' ' || i < p * final.length ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('')
        if (p < 1) timers.set(el, requestAnimationFrame(tick)); else el.textContent = final
      }
      timers.set(el, requestAnimationFrame(tick))
    }
    let lastRow: Element | null = null
    const over = (e: Event) => {
      const row = (e.target as HTMLElement).closest('.work-row')
      if (row === lastRow) return
      lastRow = row
      const n = row?.querySelector<HTMLElement>('[data-scramble]')
      if (n) scramble(n)
    }

    root.addEventListener('pointermove', move)
    root.addEventListener('pointerleave', leave)
    root.addEventListener('focusin', focus)
    root.addEventListener('mouseover', over)
    return () => {
      leave()
      root.removeEventListener('pointermove', move); root.removeEventListener('pointerleave', leave)
      root.removeEventListener('focusin', focus); root.removeEventListener('mouseover', over)
      timers.forEach((id, el) => { cancelAnimationFrame(id); if (el.dataset.final) el.textContent = el.dataset.final })
    }
  }, [list, ok])
}
