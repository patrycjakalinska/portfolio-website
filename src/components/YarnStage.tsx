import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { canRunWebGL } from '../hooks/useCanWebGL'
import { useMotionOk } from '../lib/prefs'
import type { YarnHandle } from '../three/yarnScene'
import { Photo } from './Icons'

/**
 * A real photo of the yarn is the poster (and the LCP). On capable devices a 3D ball you can drag around
 * loads after idle and crossfades in over it. Its loose strand is the thread that runs down the page.
 */
export default function YarnStage() {
  const box = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const handle = useRef<YarnHandle | null>(null)
  const [heroEl, setHeroEl] = useState<HTMLElement | null>(null)
  const [mount, setMount] = useState(false)
  const [visible, setVisible] = useState(true)
  const [ready, setReady] = useState(false)
  const ok = useMotionOk()

  useEffect(() => { setHeroEl(box.current?.closest('.hero') as HTMLElement | null) }, [])

  // The 3D ball is an enhancement for people actually using the page: it loads on the first sign of a real user
  // (pointer, key, touch, scroll), then waits for idle, so it never competes with the initial load.
  useEffect(() => {
    if (!canRunWebGL()) return
    let cancel = false
    const events = ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll'] as const
    const go = () => {
      events.forEach((n) => window.removeEventListener(n, go))
      const run = () => !cancel && setMount(true)
      setTimeout(() => ('requestIdleCallback' in window ? (window as Window).requestIdleCallback(run, { timeout: 1500 }) : run()), 250)
    }
    events.forEach((n) => window.addEventListener(n, go, { passive: true, once: true }))
    return () => { cancel = true; events.forEach((n) => window.removeEventListener(n, go)) }
  }, [])

  useEffect(() => {
    const el = heroEl
    if (!el) return
    const io = new IntersectionObserver((es) => setVisible(es[es.length - 1].isIntersecting))
    io.observe(el)
    const vis = () => setVisible(!document.hidden && el.getBoundingClientRect().bottom > 0)
    document.addEventListener('visibilitychange', vis)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis) }
  }, [heroEl])

  const low = typeof window !== 'undefined' && !window.matchMedia('(min-width: 1280px)').matches
  useEffect(() => {
    if (!mount || !host.current || !heroEl) return
    let dead = false
    import('../three/yarnScene').then(({ mountYarn }) => {
      if (dead || !host.current) return
      handle.current = mountYarn(host.current, {
        low, still: !ok, active: visible,
        stage: () => {
          const sr = box.current!.getBoundingClientRect(), hr = heroEl.getBoundingClientRect()
          return { cx: sr.left - hr.left + sr.width / 2, cy: sr.top - hr.top + sr.height / 2, width: sr.width, height: sr.height }
        },
        onReady: () => { setReady(true); document.documentElement.dataset.yarn = 'ready' },
      })
    })
    return () => { dead = true; handle.current?.dispose(); handle.current = null; delete document.documentElement.dataset.yarn; setReady(false) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mount, heroEl])
  useEffect(() => { handle.current?.setActive(visible) }, [visible])
  useEffect(() => { handle.current?.setStill(!ok) }, [ok])

  return (
    <>
      <div className="hero-yarn" id="yarn-stage" ref={box} data-gl={ready ? 'ready' : 'poster'}>
        <Photo src="/images/yarn.webp" alt="A ball of dusty pink yarn" eager width={480} height={489} />
      </div>
      {mount && heroEl && createPortal(<div className="yarn-canvas" ref={host} />, heroEl)}
    </>
  )
}
