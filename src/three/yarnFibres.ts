import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3 } from 'three'

/** Soft wool halo: thousands of curled hair strips (one draw call), camera-facing, tapered. */
export function createFibres(count: number) {
  const SEG = 4
  const base = new InstancedBufferGeometry()
  const pos: number[] = [], uvs: number[] = [], idx: number[] = []
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG
    pos.push(-1, t, 0, 1, t, 0); uvs.push(0, t, 1, t)
    if (i < SEG) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  }
  base.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  base.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2))
  base.setIndex(idx)

  const root = new Float32Array(count * 3), dir = new Float32Array(count * 3), meta = new Float32Array(count * 3)
  const v = new Vector3(), tg = new Vector3()
  for (let i = 0; i < count; i++) {
    // roots just under the outer wraps; hairs lean outward with some sideways drift
    const a = Math.random() * 6.2832, b = Math.acos(2 * Math.random() - 1)
    v.set(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a))
    const r = 1.02 + Math.random() * 0.1
    root.set([v.x * r, v.y * r, v.z * r], i * 3)
    tg.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).cross(v).normalize()
    v.multiplyScalar(0.8).addScaledVector(tg, 0.6).normalize()
    dir.set([v.x, v.y, v.z], i * 3)
    meta.set([0.07 + Math.random() * 0.16, Math.random(), Math.random()], i * 3) // length, curl sign seed, tint seed
  }
  base.setAttribute('aRoot', new InstancedBufferAttribute(root, 3))
  base.setAttribute('aDir', new InstancedBufferAttribute(dir, 3))
  base.setAttribute('aMeta', new InstancedBufferAttribute(meta, 3))
  base.instanceCount = count

  const mat = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uCam: { value: new Vector3(0, 0, 6) }, uBurst: { value: 0 }, uVis: { value: 1 }, uIntro: { value: 1 } },
    vertexShader: `attribute vec3 aRoot; attribute vec3 aDir; attribute vec3 aMeta;
      uniform float uTime; uniform vec3 uCam; uniform float uBurst; uniform float uVis;
      varying float vA; varying float vTint;
      void main(){
        float t = position.y; float side = position.x;
        float len = aMeta.x * (1.0 + uBurst * 1.5);
        vec3 perp = normalize(cross(aDir, normalize(aRoot + vec3(0.3, 0.7, 0.2))));
        float curl = (aMeta.y - 0.5) * 2.0;
        vec3 p = aRoot + aDir * len * t + perp * curl * len * t * t * 0.9;
        p += perp * sin(uTime * 0.9 + aMeta.z * 20.0 + t * 3.0) * 0.012 * t;
        vec3 tangent = normalize(aDir + perp * curl * t * 0.9);
        vec3 view = normalize(uCam - p);
        vec3 s = normalize(cross(tangent, view));
        p += s * side * 0.0055 * (1.0 - t * 0.85);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        vA = (1.0 - t) * 0.55 * uVis; vTint = aMeta.z * 0.6 + t * 0.4;
      }`,
    fragmentShader: `varying float vA; varying float vTint;
      void main(){ vec3 pink = vec3(0.949, 0.612, 0.718); vec3 cream = vec3(0.953, 0.918, 0.827);
        gl_FragColor = vec4(mix(pink, cream, vTint * 0.8), vA); }`,
  })
  const mesh = new Mesh(base, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  return { mesh, mat, geo: base }
}
