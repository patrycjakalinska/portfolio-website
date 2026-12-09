import { useEffect, useRef, useState } from 'react'
import { canRunWebGL } from '../hooks/useCanWebGL'
import { useMotionOk } from '../lib/prefs'
import type { YarnHandle } from '../three/yarnScene'
import { Photo } from './Icons'

/** Static poster first (it is the LCP). The WebGL ball loads after idle and crossfades in. */
export default function YarnStage() {
  const box = useRef<HTMLDivElement>(null)
  const [mount, setMount] = useState(false)
  const [ready, setReady] = useState(false)
  const [visible, setVisible] = useState(true)
  const ok = useMotionOk()

  useEffect(() => {
    if (!canRunWebGL()) return
    let cancel = false
    const go = () => { if (!cancel) setTimeout(() => !cancel && setMount(true), 1200) }
    const start = () => ('requestIdleCallback' in window ? (window as Window).requestIdleCallback(go, { timeout: 2000 }) : setTimeout(go, 600))
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true })
    return () => { cancel = true }
  }, [])

  useEffect(() => {
    const el = box.current
    if (!el) return
    const io = new IntersectionObserver((es) => setVisible(es[es.length - 1].isIntersecting))
    io.observe(el)
    const vis = () => setVisible(!document.hidden && el.getBoundingClientRect().bottom > 0)
    document.addEventListener('visibilitychange', vis)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis) }
  }, [])

  const host = useRef<HTMLDivElement>(null)
  const handle = useRef<YarnHandle | null>(null)
  const low = typeof window !== 'undefined' && !window.matchMedia('(min-width: 1024px)').matches
  useEffect(() => {
    if (!mount || !host.current) return
    let dead = false
    import('../three/yarnScene').then(({ mountYarn }) => {
      if (dead || !host.current) return
      handle.current = mountYarn(host.current, { low, still: !ok, active: visible, onReady: () => { setReady(true); document.documentElement.dataset.yarn = 'ready' } })
    })
    return () => { dead = true; handle.current?.dispose(); handle.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mount])
  useEffect(() => { handle.current?.setActive(visible) }, [visible])
  useEffect(() => { handle.current?.setStill(!ok) }, [ok])

  return (
    <div className="hero-yarn" id="yarn-stage" ref={box} data-gl={ready ? 'ready' : 'poster'}>
      <Photo src="/images/yarn.webp" alt="A ball of dusty pink yarn" eager width={480} height={489} />
      {mount && <div className="yarn-canvas" ref={host} />}
    </div>
  )
}
