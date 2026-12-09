import {
  AmbientLight, BufferAttribute, BufferGeometry, Color, DirectionalLight, Group, LineBasicMaterial, LineSegments, MathUtils, Mesh,
  MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Quaternion,
  Scene, SphereGeometry, Vector3, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { anchorFor } from '../lib/yarnAnchor'
import { scroll } from '../lib/scrollState'
import { Rope } from './rope'
import { buildYarn, QUALITY, STRAND_R, type YarnData } from './yarnBuild'

export interface YarnHandle { setActive(v: boolean): void; setStill(v: boolean): void; dispose(): void }
export interface StageBox { cx: number; cy: number; width: number; height: number } // css px, relative to host
interface Opts { low: boolean; still: boolean; active: boolean; stage: () => StageBox; onReady: () => void }

const NODES = 56, RADIAL = 8
const ACCENT = '#F29CB7'

const buildData = (q: typeof QUALITY.high): Promise<YarnData> =>
  new Promise<YarnData>((resolve, reject) => {
    try {
      const w = new Worker(new URL('./yarnWorker.ts', import.meta.url), { type: 'module' })
      w.onmessage = (e: MessageEvent<YarnData>) => { resolve(e.data); w.terminate() }
      w.onerror = (e) => { w.terminate(); reject(e) }
      w.postMessage(q)
    } catch (err) { reject(err) }
  }).catch(async () => buildYarn(q))

export function mountYarn(host: HTMLElement, opts: Opts): YarnHandle {
  let still = opts.still, active = opts.active, disposed = false
  const hero = (host.parentElement ?? host) as HTMLElement
  const q = opts.low ? QUALITY.mid : QUALITY.high

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 1.45
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap
  let maxDpr = opts.low ? 1.5 : 2
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr))
  const canvas = renderer.domElement
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none'
  host.appendChild(canvas)

  const scene = new Scene()
  const FOV = 24
  const camera = new PerspectiveCamera(FOV, 1, 10, 20000)
  const pmrem = new PMREMGenerator(renderer)
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = envTex; scene.environmentIntensity = 0.5
  scene.add(new AmbientLight('#F3EAD3', 0.12))
  const key = new DirectionalLight('#FFF3E0', 3.6)
  key.castShadow = true
  key.shadow.mapSize.set(opts.low ? 1024 : 2048, opts.low ? 1024 : 2048)
  key.shadow.radius = 3; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.6
  scene.add(key, key.target)
  const rim = new DirectionalLight(ACCENT, 1.4); scene.add(rim, rim.target)

  // ---- ball (unit radius, scaled to px) ----
  const ball = new Group(), spin = new Group()
  ball.add(spin); scene.add(ball)
  const yarnMat = new MeshPhysicalMaterial({ color: ACCENT, vertexColors: true, roughness: 0.78, sheen: 0.7, sheenRoughness: 0.55, sheenColor: new Color('#FBDCE5') })
  yarnMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vYuv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYuv = uv;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vYuv;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float fn = fract(sin(dot(floor(vec2(vYuv.x * 2.5, vYuv.y * 16.0)), vec2(12.9898, 78.233))) * 43758.5453);
        diffuseColor.rgb *= 0.9 + 0.2 * fn;`)
  }
  const coreMat = new MeshStandardMaterial({ color: new Color(ACCENT).multiplyScalar(0.26), roughness: 1 })
  const core = new Mesh(new SphereGeometry(0.82, 48, 32), coreMat); core.castShadow = true; core.receiveShadow = true
  spin.add(core)
  const fibreMat = new LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false })
  let yarnMesh: Mesh | null = null, fibreMesh: LineSegments | null = null
  const geos: BufferGeometry[] = []

  // ---- loose strand ----
  const sPos = new Float32Array(NODES * (RADIAL + 1) * 3), sNor = new Float32Array(NODES * (RADIAL + 1) * 3), sCol = new Float32Array(NODES * (RADIAL + 1) * 3)
  const sIdx: number[] = []
  for (let i = 0; i < NODES - 1; i++) for (let j = 0; j < RADIAL; j++) {
    const a = i * (RADIAL + 1) + j, b = a + 1, c = (i + 1) * (RADIAL + 1) + j, d = c + 1
    sIdx.push(a, c, b, b, c, d)
  }
  const sGeo = new BufferGeometry()
  sGeo.setAttribute('position', new BufferAttribute(sPos, 3)); sGeo.setAttribute('normal', new BufferAttribute(sNor, 3)); sGeo.setAttribute('color', new BufferAttribute(sCol, 3)); sGeo.setIndex(sIdx)
  const sMat = new MeshPhysicalMaterial({ color: ACCENT, vertexColors: true, roughness: 0.8, sheen: 0.7, sheenRoughness: 0.55, sheenColor: new Color('#FBDCE5') })
  const strand = new Mesh(sGeo, sMat); strand.frustumCulled = false; strand.castShadow = true; strand.receiveShadow = true
  scene.add(strand)

  // ---- geometry (built off the main thread) ----
  buildData(q).then((d) => {
    if (disposed) return
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(d.pos, 3)); g.setAttribute('normal', new BufferAttribute(d.nrm, 3))
    g.setAttribute('color', new BufferAttribute(d.col, 3)); g.setAttribute('uv', new BufferAttribute(d.uv, 2)); g.setIndex(new BufferAttribute(d.idx, 1))
    yarnMesh = new Mesh(g, yarnMat); yarnMesh.castShadow = true; yarnMesh.receiveShadow = true; yarnMesh.frustumCulled = false
    const fg = new BufferGeometry()
    fg.setAttribute('position', new BufferAttribute(d.fibre, 3)); fg.setAttribute('color', new BufferAttribute(d.fibreCol, 3))
    fibreMesh = new LineSegments(fg, fibreMat); fibreMesh.frustumCulled = false
    spin.add(yarnMesh, fibreMesh); geos.push(g, fg)
    spin.quaternion.setFromAxisAngle(new Vector3(0.3, 1, 0.2).normalize(), 0.8)
    placeAtHome()
    // compile shaders and upload the big buffers while still invisible, so revealing the canvas never stalls a frame
    const reveal = () => {
      if (disposed) return
      s.loaded = true; step(0.016); renderer.render(scene, camera)
      requestAnimationFrame(() => requestAnimationFrame(() => { if (!disposed) { opts.onReady(); kick() } }))
    }
    s.loaded = true; step(0.016); s.loaded = false
    const rc = (renderer as unknown as { compileAsync?: (s: Scene, c: PerspectiveCamera) => Promise<void> }).compileAsync
    if (rc) rc.call(renderer, scene, camera).then(reveal, reveal); else reveal()
  })

  // ---- layout (px world, origin = host centre, +y up) ----
  let W = 1, H = 1, R = 100
  const home = new Vector3(), pos = new Vector3(), vel = new Vector3(), tip = new Vector3(), root = new Vector3(), rootDir = new Vector3()
  let rope: Rope | null = null
  const fromCss = (x: number, y: number, out: Vector3) => out.set(x - W / 2, H / 2 - y, 0)
  let laidOut = false
  const layout = () => {
    const st = opts.stage()
    const an = anchorFor(st)
    const prevHome = home.clone(), prevR = R
    R = an.R
    fromCss(st.cx, st.cy, home)
    fromCss(st.cx + an.tip.x, st.cy + an.tip.y, tip)
    // a resize must never snap the ball: carry it (and the strand) along with the layout shift
    if (laidOut && rope && Math.abs(prevR - R) < 0.5) {
      const dx = home.x - prevHome.x, dy = home.y - prevHome.y
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) { return }
      pos.x += dx; pos.y += dy
      for (const v of rope.p) { v.x += dx; v.y += dy }
      for (const v of rope.prev) { v.x += dx; v.y += dy }
      rope.tip.copy(tip); rope.floorY = -H / 2 + 5
      return
    }
    laidOut = true
    ball.scale.setScalar(R)
    const r0 = new Vector3(home.x + an.root.x, home.y - an.root.y, 0)
    rope = new Rope(NODES, r0, tip, 2.6)
    rope.floorY = -H / 2 + 5
    for (let i = 0; i < 260; i++) rope.step(1 / 60, 0, r0, home, R) // let the slack settle before the first frame
    key.shadow.camera.left = -R * 1.7; key.shadow.camera.right = R * 1.7; key.shadow.camera.top = R * 1.7; key.shadow.camera.bottom = -R * 1.7
    key.shadow.camera.near = 1; key.shadow.camera.far = R * 12; key.shadow.camera.updateProjectionMatrix()
    // strand colours: diagonal twist stripes, fixed along the strand
    const pitch = R * 0.3
    for (let i = 0; i < NODES; i++) for (let j = 0; j <= RADIAL; j++) {
      const t = 0.86 + 0.14 * Math.sin((i * rope.seg) / pitch * Math.PI * 2 + (j / RADIAL) * Math.PI * 2)
      const k = (i * (RADIAL + 1) + j) * 3; sCol[k] = t; sCol[k + 1] = t; sCol[k + 2] = t
    }
    sGeo.attributes.color.needsUpdate = true
  }
  const placeAtHome = () => { pos.copy(home); vel.set(0, 0, 0) }
  const resize = () => {
    W = host.clientWidth || 1; H = host.clientHeight || 1
    renderer.setSize(W, H, false)
    camera.aspect = W / H; camera.fov = FOV
    camera.position.set(0, 0, (H / 2) / Math.tan(MathUtils.degToRad(FOV / 2)))
    camera.updateProjectionMatrix()
    const first = !laidOut
    layout()
    if (first && !s.drag) placeAtHome()
    kick()
  }
  const ro = new ResizeObserver(resize); ro.observe(host)

  // ---- state ----
  const s = { loaded: false, drag: false as boolean, mode: 'none' as 'none' | 'ball' | 'strand', ox: 0, oy: 0, moved: 0, wx: 0, wy: 0, tx: 0, ty: 0, squash: 0, squashV: 0, t: 0, idle: 0, w: new Vector3(), spinY: 3.2 }
  const q1 = new Quaternion(), ax = new Vector3(), hit = new Vector3(), tmp = new Vector3()
  const pointerWorld = (e: PointerEvent) => { const r = host.getBoundingClientRect(); return hit.set(e.clientX - r.left - W / 2, H / 2 - (e.clientY - r.top), 0) }
  const hitTest = (e: PointerEvent) => {
    const p = pointerWorld(e)
    if (p.distanceTo(pos) < R * 1.02) return 'ball' as const
    if (rope && rope.nearest(p).d < 16) return 'strand' as const
    return 'none' as const
  }
  const onDown = (e: PointerEvent) => {
    if (!s.loaded || (e.target as HTMLElement).closest('a,button,input,textarea,select')) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const m = hitTest(e)
    if (m === 'none') return
    e.preventDefault(); getSelection()?.removeAllRanges(); hero.style.userSelect = 'none'
    s.mode = m; s.drag = true; s.moved = 0; s.idle = 0
    const p = pointerWorld(e)
    s.tx = pos.x; s.ty = pos.y // otherwise the ball would lunge toward (0,0) until the first move event
    if (m === 'ball') { s.ox = pos.x - p.x; s.oy = pos.y - p.y; s.wx = p.x; s.wy = p.y }
    else if (rope) { rope.grab = rope.nearest(p).i; rope.grabTarget.set(p.x, p.y, 0.4 * R) }
    hero.setPointerCapture(e.pointerId); hero.style.cursor = 'grabbing'; kick()
  }
  const onMove = (e: PointerEvent) => {
    if (!s.loaded) return
    if (!s.drag) { const m = hitTest(e); hero.style.cursor = m === 'none' ? '' : 'grab'; return }
    const p = pointerWorld(e)
    s.moved += Math.abs(p.x - s.wx) + Math.abs(p.y - s.wy); s.wx = p.x; s.wy = p.y; s.idle = 0
    if (s.mode === 'ball') { s.tx = p.x + s.ox; s.ty = p.y + s.oy } else rope?.grabTarget.set(p.x, p.y, 0.4 * R)
    kick()
  }
  const onUp = (e: PointerEvent) => {
    if (!s.drag) return
    if (s.mode === 'ball' && s.moved < 5) { s.squashV = 6 }
    if (rope) rope.grab = -1
    s.drag = false; s.mode = 'none'
    hero.style.cursor = ''; hero.style.userSelect = ''
    if (hero.hasPointerCapture(e.pointerId)) hero.releasePointerCapture(e.pointerId)
    kick()
  }
  hero.style.touchAction = 'pan-y'
  hero.addEventListener('pointerdown', onDown); hero.addEventListener('pointermove', onMove)
  hero.addEventListener('pointerup', onUp); hero.addEventListener('pointercancel', onUp)

  // ---- frame ----
  let raf = 0, last = 0, accT = 0, accN = 0, adapted = false
  const writeStrand = () => {
    if (!rope) return
    const p = rope.p
    const T = tmp, N = new Vector3(), B = new Vector3()
    for (let i = 0; i < NODES; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(NODES - 1, i + 1)]
      T.subVectors(b, a).normalize()
      if (i === 0) { N.set(0, 0, 1).cross(T); if (N.lengthSq() < 1e-4) N.set(1, 0, 0) } else N.addScaledVector(T, -N.dot(T))
      N.normalize(); B.crossVectors(T, N).normalize()
      const t = i / (NODES - 1), k = MathUtils.smoothstep(t, 0.05, 0.95)
      const rad = (STRAND_R * R * 0.95) * (1 - k) + 1.3 * k
      for (let j = 0; j <= RADIAL; j++) {
        const ph = (j / RADIAL) * Math.PI * 2, c = Math.cos(ph), sn = Math.sin(ph)
        const nx = N.x * c + B.x * sn, ny = N.y * c + B.y * sn, nz = N.z * c + B.z * sn
        const o = (i * (RADIAL + 1) + j) * 3
        sPos[o] = p[i].x + nx * rad; sPos[o + 1] = p[i].y + ny * rad; sPos[o + 2] = p[i].z + nz * rad
        sNor[o] = nx; sNor[o + 1] = ny; sNor[o + 2] = nz
      }
    }
    sGeo.attributes.position.needsUpdate = true; sGeo.attributes.normal.needsUpdate = true
  }
  const step = (dt: number) => {
    s.t += dt
    if (s.loaded && rope) {
      const calm = still
      if (s.drag && s.mode === 'ball') {
        const k = 1 - Math.exp(-dt * 22)
        const nx = pos.x + (s.tx - pos.x) * k, ny = pos.y + (s.ty - pos.y) * k
        vel.set((nx - pos.x) / dt, (ny - pos.y) / dt, 0); pos.x = nx; pos.y = ny
      } else {
        pos.x += vel.x * dt; pos.y += vel.y * dt
        const damp = Math.exp(-dt * (calm ? 9 : 2.2)); vel.multiplyScalar(damp)
        if (vel.lengthSq() < 4) vel.set(0, 0, 0)
      }
      // keep the ball inside the hero, bouncing softly off the walls
      const minX = -W / 2 + R, maxX = W / 2 - R, minY = -H / 2 + R * 0.9, maxY = H / 2 - R * 0.9
      if (pos.x < minX) { pos.x = minX; vel.x = Math.abs(vel.x) * 0.45 } else if (pos.x > maxX) { pos.x = maxX; vel.x = -Math.abs(vel.x) * 0.45 }
      if (pos.y < minY) { pos.y = minY; vel.y = Math.abs(vel.y) * 0.45 } else if (pos.y > maxY) { pos.y = maxY; vel.y = -Math.abs(vel.y) * 0.45 }
      // tethered by the strand: it can't go farther than the yarn allows
      const dx = pos.x - tip.x, dy = pos.y - tip.y, dist = Math.hypot(dx, dy), lim = rope.length * 0.95
      if (dist > lim) { const k = lim / dist; pos.x = tip.x + dx * k; pos.y = tip.y + dy * k; vel.multiplyScalar(0.6) }
      // roll: a ball pushed across the page turns with it
      s.w.x = -vel.y / R; s.w.y = vel.x / R
      if (!calm) { s.idle += dt; s.spinY *= Math.exp(-dt * 1.4); s.w.y += 0.22 + s.spinY + scroll.velocity * 0.0009; s.w.x += Math.sin(s.t * 0.7) * 0.06 }
      const wl = s.w.length()
      if (wl > 1e-5) { ax.copy(s.w).divideScalar(wl); q1.setFromAxisAngle(ax, wl * dt); spin.quaternion.premultiply(q1) }
      s.w.z = 0; s.w.x *= 0.0; s.w.y = 0
      s.squashV += (-s.squash * 140 - s.squashV * 9) * dt; s.squash += s.squashV * dt
      const sq = 1 + s.squash * 0.06
      ball.scale.set(R * sq, R / sq, R * sq)
      ball.position.copy(pos)
      // strand root: leaves the ball on the side facing the tip, slightly low
      rootDir.set(tip.x - pos.x, tip.y - pos.y, 0).normalize().multiplyScalar(0.6).add(tmp.set(0, -0.4, 0)).normalize()
      root.copy(pos).addScaledVector(rootDir, R * 0.985); root.z = 0
      rope.step(dt, s.t, root, pos, R)
      writeStrand()
      key.position.set(pos.x - R * 2.2, pos.y + R * 3.2, R * 4.5); key.target.position.copy(pos); key.target.updateMatrixWorld()
      rim.position.set(pos.x + R * 3, pos.y - R * 1, -R * 3); rim.target.position.copy(pos)
    }
  }
  const frame = (t: number) => {
    raf = 0
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016) || 0.016; last = t
    step(dt)
    renderer.render(scene, camera)
    if (!adapted && !still && dt < 0.25) {
      accT += dt; accN++
      if (accN >= 90) {
        adapted = true
        if (accT / accN > 0.034 && maxDpr > 1) { maxDpr = 1; renderer.setPixelRatio(1); renderer.setSize(W, H, false) }
      }
    }
    const busy = s.drag || vel.lengthSq() > 4 || Math.abs(s.squash) > 0.01 || Math.abs(s.squashV) > 0.01
    if (active && (!still || busy)) raf = requestAnimationFrame(frame)
  }
  const kick = () => { if (!raf && !disposed && s.loaded) { last = 0; raf = requestAnimationFrame(frame) } }
  const onVis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0 } else if (active) kick() }
  document.addEventListener('visibilitychange', onVis)
  resize()

  return {
    setActive(v) { active = v; if (!v) { cancelAnimationFrame(raf); raf = 0; if (s.loaded) placeAtHome() } else kick() },
    setStill(v) { still = v; kick() },
    dispose() {
      disposed = true; cancelAnimationFrame(raf); ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      hero.removeEventListener('pointerdown', onDown); hero.removeEventListener('pointermove', onMove)
      hero.removeEventListener('pointerup', onUp); hero.removeEventListener('pointercancel', onUp)
      hero.style.touchAction = ''; hero.style.cursor = ''; hero.style.userSelect = ''
      geos.forEach((g) => g.dispose()); sGeo.dispose(); yarnMat.dispose(); sMat.dispose(); coreMat.dispose(); fibreMat.dispose(); core.geometry.dispose()
      envTex.dispose(); pmrem.dispose(); renderer.dispose()
      canvas.remove()
    },
  }
}
