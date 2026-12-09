import { useEffect } from 'react'
import { useMotionOk } from '../lib/prefs'

/** Cards lean up to 4° toward a fine pointer. Resets on leave/blur. */
export function useTilt(selector: string) {
  const ok = useMotionOk()
  useEffect(() => {
    if (!ok || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const els = Array.from(document.querySelectorAll<HTMLElement>(selector))
    const offs = els.map((el) => {
      let raf = 0
      const move = (e: PointerEvent) => {
        cancelAnimationFrame(raf)
        raf = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect()
          const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5
          el.style.transform = `perspective(900px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 8).toFixed(2)}deg)`
        })
      }
      const leave = () => { cancelAnimationFrame(raf); el.style.transform = '' }
      el.style.transition = 'transform .5s cubic-bezier(.2,.7,.2,1), background .2s, border-color .2s'
      el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave)
      return () => { leave(); el.style.transition = ''; el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
    })
    return () => offs.forEach((o) => o())
  }, [ok, selector])
}
