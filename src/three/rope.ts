import { CatmullRomCurve3, Vector3 } from 'three'

export const FLOOR = -1.32

/**
 * Verlet winch chain. The tip is always pinned (so the SVG thread join stays exact) and the root is
 * pinned to the ball surface. feed() inserts nodes at the root (yarn leaving the ball), reel() takes them back.
 */
export class Rope {
  base: number
  max: number
  p: Vector3[]
  prev: Vector3[]
  rest: Vector3[]
  seg: number
  acc = 0
  grab = -1
  grabTarget = new Vector3()
  ballR = 1 // 1 = full size; shrinks as yarn leaves
  anchorDir: Vector3

  constructor(points: [number, number, number][], base = 24, max = 140) {
    const curve = new CatmullRomCurve3(points.map((q) => new Vector3(...q)), false, 'centripetal')
    this.base = base
    this.max = max
    this.rest = curve.getSpacedPoints(base - 1)
    this.p = this.rest.map((v) => v.clone())
    this.prev = this.rest.map((v) => v.clone())
    let L = 0
    for (let i = 1; i < base; i++) L += this.rest[i].distanceTo(this.rest[i - 1])
    this.seg = L / (base - 1)
    this.anchorDir = this.rest[0].clone().normalize()
  }

  get n() { return this.p.length }
  /** 0..1 amount of yarn fed out */
  get u() { return Math.min(1, Math.max(0, (this.n - this.base + this.acc) / (this.max - this.base))) }

  nearest(world: Vector3) {
    let best = 1, d = Infinity
    for (let i = 1; i < this.n - 1; i++) { const x = this.p[i].distanceToSquared(world); if (x < d) { d = x; best = i } }
    return best
  }

  feed(nodesPerSec: number, dt: number) {
    this.acc += nodesPerSec * dt
    while (this.acc >= 1 && this.n < this.max) {
      const nd = this.p[0].clone().lerp(this.p[1], 0.5)
      this.p.splice(1, 0, nd); this.prev.splice(1, 0, nd.clone())
      this.acc -= 1
    }
    if (this.n >= this.max) this.acc = 0
  }

  reel(nodesPerSec: number, dt: number) {
    this.acc -= nodesPerSec * dt
    while (this.acc <= -1 && this.n > this.base) {
      this.p.splice(1, 1); this.prev.splice(1, 1)
      this.acc += 1
    }
    if (this.n <= this.base) this.acc = 0
  }

  /** jump straight to n nodes (reduced-motion / off-screen reset) */
  setCount(n: number) {
    n = Math.max(this.base, Math.min(this.max, n))
    while (this.n < n) { const nd = this.p[0].clone().lerp(this.p[1], 0.5); this.p.splice(1, 0, nd); this.prev.splice(1, 0, nd.clone()) }
    while (this.n > n) { this.p.splice(1, 1); this.prev.splice(1, 1) }
    this.acc = 0
  }

  step(dt: number, time: number) {
    const { p, prev, rest, base } = this
    const n = p.length
    const g = -1.1 * dt * dt
    const pullFrom = n === base ? 1 : n - 7
    for (let i = 1; i < n - 1; i++) {
      const cur = p[i], old = prev[i]
      const vx = (cur.x - old.x) * 0.97, vy = (cur.y - old.y) * 0.97, vz = (cur.z - old.z) * 0.97
      old.copy(cur)
      cur.x += vx; cur.y += vy + g; cur.z += vz
      if (i >= pullFrom) {
        // pull back toward the resting curve near the tip (keeps the SVG join tangent) and idle sway
        const r = rest[base - (n - i)] ?? rest[i]
        const k = n === base ? 0.0035 : 0.012
        cur.x += (r.x - cur.x) * k; cur.y += (r.y - cur.y) * k; cur.z += (r.z - cur.z) * k
        cur.x += Math.sin(time * 1.3 + i * 0.5) * 0.0009 * Math.sin((i / (n - 1)) * Math.PI)
      }
    }
    if (this.grab > 0 && this.grab < n - 1) p[this.grab].lerp(this.grabTarget, 0.55)
    const R = 1.12 * this.ballR + 0.02
    const coil = 1.86 * this.seg
    for (let it = 0; it < 8; it++) {
      for (let i = 0; i < n - 1; i++) {
        const a = p[i], b = p[i + 1]
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z
        const d = Math.hypot(dx, dy, dz) || 1e-6
        const diff = (d - this.seg) / d
        const wa = i === 0 ? 0 : 0.5, wb = i + 1 === n - 1 ? 0 : 0.5
        const tot = wa + wb
        if (!tot) continue
        const ka = (wa / tot) * diff, kb = (wb / tot) * diff
        a.x += dx * ka; a.y += dy * ka; a.z += dz * ka
        b.x -= dx * kb; b.y -= dy * kb; b.z -= dz * kb
      }
      if (n > base) {
        // curl: yarn remembers its winding, so the pile coils instead of lying straight
        for (let i = 1; i < n - 2; i++) {
          const a = p[i], b = p[i + 2]
          const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z
          const d = Math.hypot(dx, dy, dz) || 1e-6
          const f = ((d - coil) / d) * 0.08
          a.x += dx * f; a.y += dy * f; a.z += dz * f
          b.x -= dx * f; b.y -= dy * f; b.z -= dz * f
        }
      }
      for (let i = 1; i < n - 1; i++) {
        const q = p[i]
        const len = q.length()
        if (len < R) q.multiplyScalar(R / (len || 1))
        if (q.y < FLOOR) {
          q.y = FLOOR
          const o = prev[i]; o.x += (q.x - o.x) * 0.6; o.z += (q.z - o.z) * 0.6 // friction: pile stays put
        }
        if (q.z > 1.05) q.z = 1.05
        if (q.z < -0.6) q.z = -0.6
      }
      p[0].copy(this.anchorDir).multiplyScalar(1.07 * this.ballR)
      p[n - 1].copy(rest[base - 1])
    }
  }
}
