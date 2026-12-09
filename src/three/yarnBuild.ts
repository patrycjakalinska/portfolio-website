// Pure geometry (no three import) so it can run in a Web Worker.
// One continuous strand is wound the way a real ball is: bands of parallel wraps that precess sideways,
// then the winding direction changes. Each strand is a true 3-ply twist (three helical tubes), so
// silhouettes, grooves and self-shadowing come from real geometry rather than a texture.

export interface YarnData {
  pos: Float32Array; nrm: Float32Array; col: Float32Array; uv: Float32Array; idx: Uint32Array
  fibre: Float32Array; fibreCol: Float32Array
}
export interface BuildOpts { step: number; radial: number; fibres: number; cover: [number, number]; maxPts: number }

export const QUALITY: Record<'high' | 'mid', BuildOpts> = {
  high: { step: 0.04, radial: 5, fibres: 9000, cover: [0.78, 0.985], maxPts: 24000 },
  mid: { step: 0.048, radial: 4, fibres: 4500, cover: [0.7, 0.95], maxPts: 12000 },
}

export const STRAND_R = 0.04 // overall strand radius (ball radius = 1)

let seedState = 1337
const rnd = () => (seedState = (seedState * 16807) % 2147483647) / 2147483647

type V = [number, number, number]
const len = (a: V) => Math.hypot(a[0], a[1], a[2])
const norm = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const rot = (v: V, k: V, ang: number): V => { // Rodrigues, k unit
  const c = Math.cos(ang), s = Math.sin(ang), kv = dot(k, v), kx = cross(k, v)
  return [v[0] * c + kx[0] * s + k[0] * kv * (1 - c), v[1] * c + kx[1] * s + k[1] * kv * (1 - c), v[2] * c + kx[2] * s + k[2] * kv * (1 - c)]
}

export function buildYarn(o: BuildOpts): YarnData {
  seedState = 1337
  const W = STRAND_R * 2

  // ---- winding path ----
  // Two shells are wound. For each band the next great circle is the one that crosses the most still-uncovered
  // ball surface, and winding continues until the shell is (almost) fully covered, so no core ever shows through.
  const M = 2600
  const fib: V[] = Array.from({ length: M }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / M, rr = Math.sqrt(1 - y * y), th = i * 2.399963
    return [Math.cos(th) * rr, y, Math.sin(th) * rr] as V
  })
  const cov = new Uint8Array(M)
  let covered = 0
  const P: V[] = [], R: number[] = [], band: number[] = []
  let d: V = norm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5])
  let a: V = norm(cross(d, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]))
  let aTarget = a, e: V = norm(cross(a, d)), bandIdx = 0
  let wrapsLeft = 7 + rnd() * 4, wrapAng = 0, blend = 0
  const shells: [number, number, number][] = [[o.cover[0], 0.86, 0.9], [o.cover[1], 0.94, 0.97]]
  const half = Math.min(o.maxPts / 2, 1e9)
  for (const [target, r0, r1] of shells) {
    cov.fill(0); covered = 0
    const limit = P.length + half
    while (covered / M < target && P.length < limit) {
      const r = r0 + (r1 - r0) * Math.min(1, covered / (M * target))
      const dth = o.step / r
      const aEff = norm([a[0] - d[0] * dot(a, d), a[1] - d[1] * dot(a, d), a[2] - d[2] * dot(a, d)])
      d = norm(rot(d, aEff, dth))
      P.push([d[0] * r, d[1] * r, d[2] * r]); R.push(r); band.push(bandIdx)
      // mark the surface this strand now covers
      const thr = Math.cos((STRAND_R * 1.05) / r)
      for (let k = 0; k < M; k++) if (!cov[k] && dot(fib[k], d) > thr) { cov[k] = 1; covered++ }
      // precession: each wrap shifts the circle sideways by one strand width, so wraps lie side by side
      a = norm(rot(a, e, dth * (W / r) / (2 * Math.PI)))
      if (blend > 0) { blend--; a = norm([a[0] + (aTarget[0] - a[0]) * 0.08, a[1] + (aTarget[1] - a[1]) * 0.08, a[2] + (aTarget[2] - a[2]) * 0.08]) }
      wrapAng += dth
      if (wrapAng > Math.PI * 2) {
        wrapAng -= Math.PI * 2; wrapsLeft--
        if (wrapsLeft <= 0) {
          wrapsLeft = 7 + rnd() * 4; bandIdx++
          // next band: the great circle through here whose belt covers the most uncovered surface
          let best: V = a, bestScore = -1
          for (let c = 0; c < 28; c++) {
            let cand = norm(cross(d, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]))
            if (rnd() < 0.5) cand = [-cand[0], -cand[1], -cand[2]]
            let score = 0
            for (let k = 0; k < M; k += 2) if (!cov[k] && Math.abs(dot(fib[k], cand)) < 0.3) score++
            if (score > bestScore) { bestScore = score; best = cand }
          }
          aTarget = best; blend = 70
          e = norm(cross(aTarget, d))
        }
      }
    }
  }
  const n = P.length

  // ---- 3-ply tubes ----
  const PLIES = 3
  const rp = STRAND_R / 2.155, rho = (2 * rp) / Math.sqrt(3)
  const TW = 13 // ply twist per unit length
  const RV = o.radial + 1 // seam vertex duplicated for clean uv
  const vCount = n * PLIES * RV
  const pos = new Float32Array(vCount * 3), nrm = new Float32Array(vCount * 3), col = new Float32Array(vCount * 3), uv = new Float32Array(vCount * 2)
  const idx = new Uint32Array((n - 1) * PLIES * o.radial * 6)
  const Ns: V[] = [], Bs: V[] = []
  for (let i = 0; i < n; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[Math.min(n - 1, i + 1)]
    const T = norm([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]])
    const N0 = norm(P[i])
    const B = norm(cross(T, N0)); const N = cross(B, T)
    Ns.push(N); Bs.push(B)
  }
  let vi = 0, ii = 0, arc = 0
  for (let i = 0; i < n; i++) {
    if (i) arc += o.step
    const N = Ns[i], B = Bs[i], p = P[i]
    const depth = Math.min(1, Math.max(0, (R[i] - 0.86) / 0.11))
    const bandTone = 0.94 + 0.08 * ((band[i] * 0.6180339) % 1)
    const slow = 0.96 + 0.06 * Math.sin(arc * 3.1 + band[i])
    for (let k = 0; k < PLIES; k++) {
      const phi = arc * TW + (k * 2 * Math.PI) / PLIES
      const cN = Math.cos(phi), cB = Math.sin(phi)
      const c: V = [p[0] + rho * (cN * N[0] + cB * B[0]), p[1] + rho * (cN * N[1] + cB * B[1]), p[2] + rho * (cN * N[2] + cB * B[2])]
      const plyTone = [1.0, 0.93, 1.05][k]
      for (let j = 0; j < RV; j++) {
        const al = (j / o.radial) * 2 * Math.PI
        const ca = Math.cos(al), sa = Math.sin(al)
        const nx = ca * N[0] + sa * B[0], ny = ca * N[1] + sa * B[1], nz = ca * N[2] + sa * B[2]
        const o3 = vi * 3
        pos[o3] = c[0] + rp * nx; pos[o3 + 1] = c[1] + rp * ny; pos[o3 + 2] = c[2] + rp * nz
        nrm[o3] = nx; nrm[o3 + 1] = ny; nrm[o3 + 2] = nz
        // ambient occlusion: sides facing the strand axis (inside the twist) and inner layers sit in shadow
        const toAxis = -(nx * (cN * N[0] + cB * B[0]) + ny * (cN * N[1] + cB * B[1]) + nz * (cN * N[2] + cB * B[2]))
        const ao = (0.42 + 0.58 * (1 - Math.max(0, toAxis))) * (0.6 + 0.4 * depth)
        const t = plyTone * bandTone * slow * ao
        col[o3] = t; col[o3 + 1] = t * (0.98 + 0.03 * Math.sin(arc * 9 + k)); col[o3 + 2] = t * 0.99
        uv[vi * 2] = arc * 18; uv[vi * 2 + 1] = j / o.radial + k
        vi++
      }
    }
  }
  const ringBase = (i: number, k: number) => (i * PLIES + k) * RV
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < PLIES; k++) for (let j = 0; j < o.radial; j++) {
    const A = ringBase(i, k) + j, Bv = A + 1, C = ringBase(i + 1, k) + j, D = C + 1
    idx[ii++] = A; idx[ii++] = C; idx[ii++] = Bv; idx[ii++] = Bv; idx[ii++] = C; idx[ii++] = D
  }

  // ---- fuzz: short curled fibres lying along the strand ----
  const fibre = new Float32Array(o.fibres * 4 * 3), fibreCol = new Float32Array(o.fibres * 4 * 3)
  for (let f = 0; f < o.fibres; f++) {
    const i = Math.floor(rnd() * (n - 2)) + 1
    const N = Ns[i], B = Bs[i], p = P[i]
    const T = norm(cross(N, B))
    const beta = rnd() * Math.PI * 2, cb = Math.cos(beta), sb = Math.sin(beta)
    const out: V = [cb * N[0] + sb * B[0], cb * N[1] + sb * B[1], cb * N[2] + sb * B[2]]
    const L = 0.022 + rnd() * 0.05, sg = rnd() < 0.5 ? -1 : 1, curl = (rnd() - 0.5) * 0.9
    const side: V = cross(out, T)
    const q0: V = [p[0] + out[0] * STRAND_R * 0.95, p[1] + out[1] * STRAND_R * 0.95, p[2] + out[2] * STRAND_R * 0.95]
    const mk = (t1: number, t2: number, t3: number): V => [q0[0] + out[0] * t1 + T[0] * t2 * sg + side[0] * t3, q0[1] + out[1] * t1 + T[1] * t2 * sg + side[1] * t3, q0[2] + out[2] * t1 + T[2] * t2 * sg + side[2] * t3]
    const q1 = mk(L * 0.45, L * 0.25, L * curl * 0.4), q2 = mk(L * 0.7, L * 0.85, L * curl)
    const pts = [q0, q1, q1, q2]
    const mixc = rnd()
    for (let m = 0; m < 4; m++) {
      const o3 = (f * 4 + m) * 3
      fibre[o3] = pts[m][0]; fibre[o3 + 1] = pts[m][1]; fibre[o3 + 2] = pts[m][2]
      const fade = m < 2 ? 0.9 : 0.5
      fibreCol[o3] = (0.95 + 0.03 * mixc) * fade; fibreCol[o3 + 1] = (0.6 + 0.2 * mixc) * fade; fibreCol[o3 + 2] = (0.7 + 0.15 * mixc) * fade
    }
  }
  return { pos, nrm, col, uv, idx, fibre, fibreCol }
}
