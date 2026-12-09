import { CatmullRomCurve3, Vector3 } from 'three'

/** Verlet rope: both ends pinned (so the SVG thread join stays exact), middle sways and can be tugged. */
export class Rope {
  n: number
  p: Vector3[]
  prev: Vector3[]
  rest: Vector3[]
  seg: number
  grab = -1
  grabTarget = new Vector3()

  constructor(points: [number, number, number][], n = 24) {
    const curve = new CatmullRomCurve3(points.map((q) => new Vector3(...q)), false, 'centripetal')
    this.n = n
    this.rest = curve.getSpacedPoints(n - 1)
    this.p = this.rest.map((v) => v.clone())
    this.prev = this.rest.map((v) => v.clone())
    let L = 0
    for (let i = 1; i < n; i++) L += this.rest[i].distanceTo(this.rest[i - 1])
    this.seg = L / (n - 1)
  }

  nearest(world: Vector3) {
    let best = 0, d = Infinity
    for (let i = 1; i < this.n - 1; i++) { const x = this.p[i].distanceToSquared(world); if (x < d) { d = x; best = i } }
    return best
  }

  step(dt: number, time: number) {
    const { n, p, prev, rest } = this
    const g = -0.9 * dt * dt
    for (let i = 1; i < n - 1; i++) {
      const cur = p[i], old = prev[i]
      const vx = (cur.x - old.x) * 0.965, vy = (cur.y - old.y) * 0.965, vz = (cur.z - old.z) * 0.965
      old.copy(cur)
      // gentle idle sway + pull back toward the resting curve so it always returns to the SVG join
      const sway = Math.sin(time * 1.3 + i * 0.5) * 0.0009 * Math.sin((i / (n - 1)) * Math.PI)
      cur.x += vx + (rest[i].x - cur.x) * 0.03 * dt * 60 * dt * 6 + sway
      cur.y += vy + g + (rest[i].y - cur.y) * 0.03 * dt * 60 * dt * 6
      cur.z += vz + (rest[i].z - cur.z) * 0.03 * dt * 60 * dt * 6
    }
    if (this.grab > 0) p[this.grab].lerp(this.grabTarget, 0.55)
    for (let it = 0; it < 6; it++) {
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
      p[0].copy(rest[0]); p[n - 1].copy(rest[n - 1])
    }
  }
}
