import { BufferAttribute, BufferGeometry, Vector3 } from 'three'

export interface YarnQuality { strands: number; segments: number; radial: number; layers: number }
export const QUALITY: Record<'high' | 'low', YarnQuality> = {
  high: { strands: 230, segments: 80, radial: 5, layers: 7 },
  low: { strands: 100, segments: 48, radial: 4, layers: 6 },
}

// small deterministic PRNG so the ball looks the same between renders
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * One merged BufferGeometry (single draw call) of tube strands that wrap a sphere on
 * slowly precessing great circles. Built by hand: no TubeGeometry merging, no temp curves.
 * Extra attributes: aSeed (per strand), aT (0..1 along strand) for the shader.
 */
export function buildYarn({ strands, segments, radial, layers }: YarnQuality, tubeRadius = 0.052): BufferGeometry {
  const rand = rng(1337)
  const ringCount = segments + 1
  const vertsPerStrand = ringCount * radial
  const total = strands * vertsPerStrand
  const pos = new Float32Array(total * 3)
  const nor = new Float32Array(total * 3)
  const uv = new Float32Array(total * 2)
  const seed = new Float32Array(total)
  const tt = new Float32Array(total)
  const idx = total > 65535 ? new Uint32Array(strands * segments * radial * 6) : new Uint16Array(strands * segments * radial * 6)

  const n = new Vector3(), u = new Vector3(), w = new Vector3()
  const p = new Vector3(), tan = new Vector3(), rad = new Vector3(), bin = new Vector3()
  let vi = 0, ii = 0

  const point = (out: Vector3, a: number, r: number, wob: number) => {
    // circle in the plane spanned by u,w (both perpendicular to n), with a gentle precession wobble out of plane
    out.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a))
    out.addScaledVector(n, wob)
    return out.normalize().multiplyScalar(r)
  }

  for (let s = 0; s < strands; s++) {
    // random axis
    const th = rand() * Math.PI * 2, z = rand() * 2 - 1, rr = Math.sqrt(1 - z * z)
    n.set(rr * Math.cos(th), z, rr * Math.sin(th))
    u.set(0, 1, 0)
    if (Math.abs(n.y) > 0.9) u.set(1, 0, 0)
    u.cross(n).normalize()
    w.crossVectors(n, u)

    const layer = Math.floor(rand() * layers)
    const baseR = 1 + layer * 0.045 - 0.1
    const a0 = rand() * Math.PI * 2
    const arc = Math.PI * (1.6 + rand() * 1.4) // 1.15–2 half-turns
    const wobA = 0.05 + rand() * 0.14, wobF = 1 + Math.floor(rand() * 3), wobP = rand() * 6.28
    const sd = rand()

    for (let k = 0; k <= segments; k++) {
      const t = k / segments
      const a = a0 + t * arc
      const wob = Math.sin(t * Math.PI * wobF + wobP) * wobA
      const r = baseR + Math.sin(t * 17 + sd * 40) * 0.006
      point(p, a, r, wob)
      // tangent by finite difference
      point(tan, a + 0.01, r, Math.sin((t + 0.01 / arc) * Math.PI * wobF + wobP) * wobA).sub(p).normalize()
      rad.copy(p).normalize()
      bin.crossVectors(tan, rad).normalize()
      rad.crossVectors(bin, tan).normalize()
      // taper ends so strands tuck into the ball
      const taper = Math.min(1, Math.min(t, 1 - t) * 12 + 0.25)
      for (let j = 0; j < radial; j++) {
        const phi = (j / radial) * Math.PI * 2
        const c = Math.cos(phi), sn = Math.sin(phi)
        const nx = rad.x * c + bin.x * sn, ny = rad.y * c + bin.y * sn, nz = rad.z * c + bin.z * sn
        pos[vi * 3] = p.x + nx * tubeRadius * taper
        pos[vi * 3 + 1] = p.y + ny * tubeRadius * taper
        pos[vi * 3 + 2] = p.z + nz * tubeRadius * taper
        nor[vi * 3] = nx; nor[vi * 3 + 1] = ny; nor[vi * 3 + 2] = nz
        uv[vi * 2] = t * arc * 6; uv[vi * 2 + 1] = j / radial
        seed[vi] = sd; tt[vi] = t
        vi++
      }
    }
    const base = s * vertsPerStrand
    for (let k = 0; k < segments; k++) {
      for (let j = 0; j < radial; j++) {
        const a = base + k * radial + j
        const b = base + k * radial + ((j + 1) % radial)
        const c = base + (k + 1) * radial + j
        const d = base + (k + 1) * radial + ((j + 1) % radial)
        idx[ii++] = a; idx[ii++] = c; idx[ii++] = b
        idx[ii++] = b; idx[ii++] = c; idx[ii++] = d
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('normal', new BufferAttribute(nor, 3))
  g.setAttribute('uv', new BufferAttribute(uv, 2))
  g.setAttribute('aSeed', new BufferAttribute(seed, 1))
  g.setAttribute('aT', new BufferAttribute(tt, 1))
  g.setIndex(new BufferAttribute(idx, 1))
  g.computeBoundingSphere()
  return g
}
