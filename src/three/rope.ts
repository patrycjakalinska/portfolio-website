import { Vector3 } from 'three'

/**
 * Verlet strand in screen-pixel units. The root rides on the ball's surface, the tip is pinned to the page thread
 * (so the SVG join stays exact). Slack lets the ball roam; the strand sags and swings as you move it.
 */
export class Rope {
  p: Vector3[]
  prev: Vector3[]
  seg: number
  length: number
  grab = -1
  floorY = -1e9
  grabTarget = new Vector3()
  constructor(public n: number, root: Vector3, public tip: Vector3, slack: number) {
    this.length = root.distanceTo(tip) * slack
    this.seg = this.length / (n - 1)
    this.p = Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1), v = root.clone().lerp(tip, t); v.y -= Math.sin(t * Math.PI) * this.length * 0.12; return v
    })
    this.prev = this.p.map((v) => v.clone())
  }
  nearest(w: Vector3) {
    let best = 1, d = Infinity
    for (let i = 1; i < this.n - 1; i++) { const x = this.p[i].distanceToSquared(w); if (x < d) { d = x; best = i } }
    return { i: best, d: Math.sqrt(d) }
  }
  step(dt: number, time: number, root: Vector3, ball: Vector3, R: number) {
    const { p, prev, n } = this
    const g = -1500 * dt * dt
    for (let i = 1; i < n - 1; i++) {
      const c = p[i], o = prev[i]
      const vx = (c.x - o.x) * 0.975, vy = (c.y - o.y) * 0.975, vz = (c.z - o.z) * 0.9
      o.copy(c)
      c.x += vx + Math.sin(time * 1.1 + i * 0.6) * 0.012; c.y += vy + g; c.z += vz
    }
    if (this.grab > 0 && this.grab < n - 1) p[this.grab].lerp(this.grabTarget, 0.6)
    const rr = R * 1.04
    for (let it = 0; it < 10; it++) {
      for (let i = 0; i < n - 1; i++) {
        const a = p[i], b = p[i + 1]
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z
        const d = Math.hypot(dx, dy, dz) || 1e-6
        const diff = (d - this.seg) / d
        const wa = i === 0 ? 0 : 0.5, wb = i + 1 === n - 1 ? 0 : 0.5
        const tot = wa + wb
        if (!tot) continue
        a.x += dx * diff * (wa / tot); a.y += dy * diff * (wa / tot); a.z += dz * diff * (wa / tot)
        b.x -= dx * diff * (wb / tot); b.y -= dy * diff * (wb / tot); b.z -= dz * diff * (wb / tot)
      }
      // the ball is solid
      for (let i = 2; i < n - 1; i++) {
        const q = p[i]
        const dx = q.x - ball.x, dy = q.y - ball.y, dz = q.z - ball.z
        const d = Math.hypot(dx, dy, dz)
        if (d < rr) { const k = rr / (d || 1); q.set(ball.x + dx * k, ball.y + dy * k, ball.z + dz * k) }
        if (q.y < this.floorY) { q.y = this.floorY; prev[i].x += (q.x - prev[i].x) * 0.35 } // slack lies on the floor
        if (q.z < -R) q.z = -R
        if (q.z > R) q.z = R
      }
      p[0].copy(root); p[n - 1].copy(this.tip)
    }
  }
}
