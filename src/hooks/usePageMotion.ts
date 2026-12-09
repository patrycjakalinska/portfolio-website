import { useEffect } from 'react'
import { useMotionOk } from '../lib/prefs'

type Cleanup = () => void

/** Scroll-triggered headline, section and pill reveals. Transform/opacity only. Fully reverted when motion is off. */
export function usePageMotion() {
  const ok = useMotionOk()
  useEffect(() => {
    if (!ok) return
    let dead = false
    const cleanups: Cleanup[] = []

    const run = async () => {
      const { animate, splitText, stagger } = await import('../lib/anime') // loaded on demand, off the critical path
      if (dead) return
      const root = document

      // 1. headlines: per-letter rise inside a clipped line. Split lazily, only as each one nears the viewport.
      root.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => {
        let sp: ReturnType<typeof splitText> | null = null
        const hero = el.closest('.hero') !== null
        const io = new IntersectionObserver(([e]) => {
          if (!e.isIntersecting) return
          io.disconnect()
          sp = splitText(el, { lines: { wrap: 'clip' }, chars: true, accessible: true })
          sp.chars.forEach((c: HTMLElement) => { c.style.opacity = '0' })
          el.classList.add('is-split')
          const a = animate(sp.chars, { translateY: ['105%', '0%'], opacity: [0, 1], duration: 900, ease: 'outExpo', delay: stagger(hero ? 28 : 18) })
          cleanups.push(() => a.revert())
        }, { rootMargin: '0px 0px -12% 0px' })
        io.observe(el)
        cleanups.push(() => { io.disconnect(); sp?.revert(); el.classList.remove('is-split') })
      })

      // 2. sections fade + rise (individual `translate` property so CSS rotations on cards are untouched)
      const reveal = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return
          const el = e.target as HTMLElement
          reveal.unobserve(el)
          el.classList.add('is-in')
          const a = animate(el, { opacity: [0, 1], translate: ['0px 40px', '0px 0px'], duration: 1000, ease: 'outCubic' })
          cleanups.push(() => a.revert())
        })
      }, { rootMargin: '0px 0px -8% 0px' })
      root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => reveal.observe(el))
      cleanups.push(() => { reveal.disconnect(); root.querySelectorAll('.is-in').forEach((el) => { el.classList.remove('is-in'); (el as HTMLElement).style.cssText = '' }) })

      // 3. skill pills stagger in
      root.querySelectorAll<HTMLElement>('.pill-list').forEach((list) => {
        const pills = list.querySelectorAll<HTMLElement>('[data-pill]')
        if (!pills.length) return
        pills.forEach((p) => { p.style.opacity = '0' })
        const io = new IntersectionObserver(([e]) => {
          if (!e.isIntersecting) return
          io.disconnect()
          const a = animate(pills, { opacity: [0, 1], translateY: [16, 0], scale: [0.9, 1], duration: 700, ease: 'outBack', delay: stagger(70) })
          cleanups.push(() => a.revert())
        }, { rootMargin: '0px 0px -10% 0px' })
        io.observe(list)
        cleanups.push(() => { io.disconnect(); pills.forEach((p) => { p.style.cssText = '' }) })
      })
    }

    const fonts = Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))])
    fonts.then(run).catch(() => { document.documentElement.dataset.motion = 'off' }) // never leave content hidden
    return () => { dead = true; cleanups.forEach((c) => c()) }
  }, [ok])
}
