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
  const [hint, setHint] = useState(false)
  const [msg, setMsg] = useState('')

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
      handle.current = mountYarn(host.current, { low, still: !ok, active: visible, onReady: () => { setReady(true); document.documentElement.dataset.yarn = 'ready' },
        onUnravel: (ph) => {
          if (ph === 'start') { setHint(false); try { localStorage.setItem('cy-unravelled', '1') } catch { /* ignore */ } }
          if (ph === 'max') setMsg('Yarn unravelled. The thread follows it down the page.')
          if (ph === 'rewound') setMsg('Yarn wound back up.')
        } })
    })
    return () => { dead = true; handle.current?.dispose(); handle.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mount])
  useEffect(() => {
    if (!ready) return
    let seen = false
    try { seen = !!localStorage.getItem('cy-unravelled') } catch { /* ignore */ }
    if (seen) return
    const t = setTimeout(() => setHint(true), 2200)
    return () => clearTimeout(t)
  }, [ready])
  useEffect(() => { handle.current?.setActive(visible) }, [visible])
  useEffect(() => { handle.current?.setStill(!ok) }, [ok])

  return (
    <div className="hero-yarn" id="yarn-stage" ref={box} data-gl={ready ? 'ready' : 'poster'}>
      <Photo src="/images/yarn.webp" alt="A ball of dusty pink yarn" eager width={480} height={489} />
      {mount && <div className="yarn-canvas" ref={host} />}
      {mount && ready && (
        <>
          <button className="yarn-hold" aria-label="Unravel the yarn: hold Space or Enter" aria-describedby="yarn-hint"
            onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); handle.current?.hold(true) } }}
            onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') handle.current?.hold(false) }}
            onBlur={() => handle.current?.hold(false)} />
          <p id="yarn-hint" className={`yarn-hint ${hint ? 'is-on' : ''}`}>hold to unravel</p>
          <span className="visually-hidden" role="status">{msg}</span>
        </>
      )}
    </div>
  )
}
