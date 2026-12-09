import { BufferAttribute, BufferGeometry, Vector3 } from 'three'

export interface YarnQuality { strands: number; segments: number; radial: number; layers: number; tube: number }
export const QUALITY: Record<'high' | 'low', YarnQuality> = {
  high: { strands: 170, segments: 80, radial: 8, layers: 7, tube: 0.062 },
  low: { strands: 90, segments: 48, radial: 6, layers: 6, tube: 0.072 },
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
 * slowly precessing great circles. Rings carry a duplicated seam vertex so the ply twist tiles cleanly.
 * Extra attributes: aSeed (per strand), aT (0..1 along), aTangent, aAO (layer occlusion), aRank (peel order).
 */
export function buildYarn({ strands, segments, radial, layers, tube }: YarnQuality): BufferGeometry {
  const rand = rng(1337)
  const ringCount = segments + 1
  const ringVerts = radial + 1
  const vertsPerStrand = ringCount * ringVerts
  const total = strands * vertsPerStrand
  const pos = new Float32Array(total * 3)
  const nor = new Float32Array(total * 3)
  const tgt = new Float32Array(total * 3)
  const uv = new Float32Array(total * 2)
  const seed = new Float32Array(total)
  const tt = new Float32Array(total)
  const ao = new Float32Array(total)
  const rank = new Float32Array(total)
  const triCount = strands * segments * radial * 6
  const idx = total > 65535 ? new Uint32Array(triCount) : new Uint16Array(triCount)

  const n = new Vector3(), u = new Vector3(), w = new Vector3()
  const p = new Vector3(), tan = new Vector3(), rad = new Vector3(), bin = new Vector3()
  let vi = 0, ii = 0

  const point = (out: Vector3, a: number, r: number, wob: number) => {
    out.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a))
    out.addScaledVector(n, wob)
    return out.normalize().multiplyScalar(r)
  }

  for (let s = 0; s < strands; s++) {
    const th = rand() * Math.PI * 2, z = rand() * 2 - 1, rr = Math.sqrt(1 - z * z)
    n.set(rr * Math.cos(th), z, rr * Math.sin(th))
    u.set(0, 1, 0)
    if (Math.abs(n.y) > 0.9) u.set(1, 0, 0)
    u.cross(n).normalize()
    w.crossVectors(n, u)

    const layer = Math.floor(rand() * layers)
    const baseR = 1 + layer * 0.05 - 0.1
    const a0 = rand() * Math.PI * 2
    const arc = Math.PI * (1.6 + rand() * 1.4)
    const wobA = 0.05 + rand() * 0.14, wobF = 1 + Math.floor(rand() * 3), wobP = rand() * 6.28
    const sd = rand()
    const layerAO = 0.5 + 0.5 * (layer / (layers - 1))
    const peelRank = 1 - (layer + sd * 0.95) / layers

    for (let k = 0; k <= segments; k++) {
      const t = k / segments
      const a = a0 + t * arc
      const wob = Math.sin(t * Math.PI * wobF + wobP) * wobA
      const r = baseR + Math.sin(t * 17 + sd * 40) * 0.006
      point(p, a, r, wob)
      point(tan, a + 0.01, r, Math.sin((t + 0.01 / arc) * Math.PI * wobF + wobP) * wobA).sub(p).normalize()
      rad.copy(p).normalize()
      bin.crossVectors(tan, rad).normalize()
      rad.crossVectors(bin, tan).normalize()
      const taper = Math.min(1, Math.min(t, 1 - t) * 12 + 0.25)
      const ends = 0.6 + 0.4 * Math.min(1, Math.min(t, 1 - t) * 8)
      for (let j = 0; j <= radial; j++) {
        const phi = (j / radial) * Math.PI * 2
        const c = Math.cos(phi), sn = Math.sin(phi)
        const nx = rad.x * c + bin.x * sn, ny = rad.y * c + bin.y * sn, nz = rad.z * c + bin.z * sn
        pos[vi * 3] = p.x + nx * tube * taper
        pos[vi * 3 + 1] = p.y + ny * tube * taper
        pos[vi * 3 + 2] = p.z + nz * tube * taper
        nor[vi * 3] = nx; nor[vi * 3 + 1] = ny; nor[vi * 3 + 2] = nz
        tgt[vi * 3] = tan.x; tgt[vi * 3 + 1] = tan.y; tgt[vi * 3 + 2] = tan.z
        uv[vi * 2] = t * arc * 6; uv[vi * 2 + 1] = j / radial
        seed[vi] = sd; tt[vi] = t; ao[vi] = layerAO * ends; rank[vi] = peelRank
        vi++
      }
    }
    const base = s * vertsPerStrand
    for (let k = 0; k < segments; k++) {
      for (let j = 0; j < radial; j++) {
        const a = base + k * ringVerts + j
        const b = a + 1
        const c = a + ringVerts
        const d = c + 1
        idx[ii++] = a; idx[ii++] = c; idx[ii++] = b
        idx[ii++] = b; idx[ii++] = c; idx[ii++] = d
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('normal', new BufferAttribute(nor, 3))
  g.setAttribute('aTangent', new BufferAttribute(tgt, 3))
  g.setAttribute('uv', new BufferAttribute(uv, 2))
  g.setAttribute('aSeed', new BufferAttribute(seed, 1))
  g.setAttribute('aT', new BufferAttribute(tt, 1))
  g.setAttribute('aAO', new BufferAttribute(ao, 1))
  g.setAttribute('aRank', new BufferAttribute(rank, 1))
  g.setIndex(new BufferAttribute(idx, 1))
  g.computeBoundingSphere()
  return g
}
