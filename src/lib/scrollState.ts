// One shared scroll reader for the whole page: components read it, nobody re-listens.
export const scroll = { y: 0, velocity: 0, max: 1, progress: 0, heroProgress: 0 }
type Cb = (dt: number) => void
const subs = new Set<Cb>()
let raf = 0
let last = 0
let prevY = 0
let running = false

function loop(t: number) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016)
  last = t
  const y = window.scrollY
  const v = (y - prevY) / Math.max(dt, 0.001) // px/s
  prevY = y
  scroll.y = y
  scroll.velocity += (v - scroll.velocity) * Math.min(1, dt * 8)
  scroll.max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
  scroll.progress = Math.min(1, y / scroll.max)
  scroll.heroProgress = Math.min(1, y / Math.max(1, window.innerHeight * 0.9))
  subs.forEach((cb) => cb(dt))
  raf = requestAnimationFrame(loop)
}

function start() {
  if (running) return
  running = true
  last = performance.now()
  prevY = window.scrollY
  raf = requestAnimationFrame(loop)
}
function stop() { running = false; cancelAnimationFrame(raf) }

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : subs.size && start()))
}

/** Subscribe to the shared frame loop (runs only while at least one subscriber exists). */
export function onFrame(cb: Cb) {
  subs.add(cb)
  start()
  return () => { subs.delete(cb); if (!subs.size) stop() }
}
