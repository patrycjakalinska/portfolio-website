import { useEffect } from 'react'
import { useMotionOk } from '../lib/prefs'

/** Buttons/links with .magnetic lean toward a fine pointer. Uses the `translate` property only. */
export function useMagnetic() {
  const ok = useMotionOk()
  useEffect(() => {
    if (!ok || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const els = Array.from(document.querySelectorAll<HTMLElement>('.magnetic'))
    const offs = els.map((el) => {
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect()
        const x = (e.clientX - (r.left + r.width / 2)) * 0.28
        const y = (e.clientY - (r.top + r.height / 2)) * 0.4
        el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`
      }
      const leave = () => { el.style.translate = '0 0' }
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerleave', leave)
      return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); el.style.translate = '' }
    })
    return () => offs.forEach((o) => o())
  }, [ok])
}
