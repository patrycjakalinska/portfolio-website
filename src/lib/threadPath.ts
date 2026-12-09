export interface Pt { x: number; y: number }

/** Catmull-Rom through points → cubic Bezier path string */
export function smooth(pts: Pt[], tension = 1): string {
  if (pts.length < 2) return ''
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2
    const c1 = { x: p1.x + ((p2.x - p0.x) / 6) * tension, y: p1.y + ((p2.y - p0.y) / 6) * tension }
    const c2 = { x: p2.x - ((p3.x - p1.x) / 6) * tension, y: p2.y - ((p3.y - p1.y) / 6) * tension }
    d += `C${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  return d
}

/** a loose loop hanging off an edge: thread leaves the edge at y, circles once toward the page, rejoins lower */
export function loop(edgeX: number, y: number, dir: 1 | -1, r: number): Pt[] {
  const cx = edgeX + dir * r * 1.15, cy = y
  const pts: Pt[] = [{ x: edgeX, y: y - r * 1.4 }]
  const steps = 7
  for (let k = 0; k <= steps; k++) {
    // start at the top, sweep through the inner side, around the bottom and back out
    const a = -Math.PI / 2 + (k / steps) * Math.PI * 2.0
    pts.push({ x: cx + Math.cos(a) * r * -dir, y: cy + Math.sin(a) * r })
  }
  pts.push({ x: edgeX, y: y + r * 2.1 })
  return pts
}
