import {
  NeutralToneMapping, HemisphereLight, BufferAttribute, BufferGeometry, Color, DirectionalLight, Group, MathUtils, Mesh,
  MeshStandardMaterial, MeshPhysicalMaterial, PerspectiveCamera, Plane, Points, Raycaster, Scene, ShaderMaterial, SphereGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { CAM, LOOSE_POINTS, LOOSE_RADIUS } from '../lib/yarnAnchor'
import { scroll } from '../lib/scrollState'
import { yarnState } from '../lib/yarnState'
import { Rope } from './rope'
import { buildYarn, QUALITY } from './yarnGeometry'
import { createFibres } from './yarnFibres'
import { createYarnMaterial } from './yarnMaterial'

export type UnravelPhase = 'start' | 'max' | 'rewound'
export interface YarnHandle { setActive(v: boolean): void; setStill(v: boolean): void; hold(on: boolean): void; dispose(): void }
interface Opts { low: boolean; still: boolean; active: boolean; onReady: () => void; onUnravel?: (phase: UnravelPhase) => void }

const RADIAL = 6

export function mountYarn(host: HTMLElement, opts: Opts): YarnHandle {
  let still = opts.still, active = opts.active, disposed = false
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.toneMapping = NeutralToneMapping
  let maxDpr = opts.low ? 1.5 : 2
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr))
  const canvas = renderer.domElement
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y'
  host.appendChild(canvas)

  const scene = new Scene()
  const camera = new PerspectiveCamera(CAM.fov, 1, 0.1, 50)
  camera.position.set(0, 0, CAM.z)
  scene.add(new HemisphereLight('#F3EAD3', '#7a5a62', 1.5))
  const key = new DirectionalLight('#F3EAD3', 2.1 * Math.PI); key.position.set(-3, 3.5, 4); scene.add(key)
  const rim = new DirectionalLight('#F29CB7', 1.5 * Math.PI); rim.position.set(4, -1, -3); scene.add(rim)

  // ball
  const outer = new Group() // rolls with scroll
  const ball = new Group() // drag / spin
  outer.add(ball); scene.add(outer)
  const geo = buildYarn(opts.low ? QUALITY.low : QUALITY.high)
  const { material, uniforms } = createYarnMaterial()
  ball.add(new Mesh(geo, material))
  const coreG = new SphereGeometry(0.9, 40, 28)
  const coreM = new MeshStandardMaterial({ color: new Color('#F29CB7').multiplyScalar(0.72), roughness: 1 })
  ball.add(new Mesh(coreG, coreM))
  const fib = createFibres(opts.low ? 1200 : 4500)
  ball.add(fib.mesh)
  const camObj = new Vector3()
  ball.rotation.set(0.35, 0.4, -0.16)

  // loose strand (verlet)
  const rope = new Rope(LOOSE_POINTS, 24, opts.low ? 96 : 140)
  const N = rope.max
  const sPos = new Float32Array(N * RADIAL * 3), sNor = new Float32Array(N * RADIAL * 3)
  const sIdx: number[] = []
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < RADIAL; j++) {
    const a = i * RADIAL + j, b = i * RADIAL + ((j + 1) % RADIAL), c = (i + 1) * RADIAL + j, d = (i + 1) * RADIAL + ((j + 1) % RADIAL)
    sIdx.push(a, c, b, b, c, d)
  }
  const sGeo = new BufferGeometry()
  sGeo.setAttribute('position', new BufferAttribute(sPos, 3)); sGeo.setAttribute('normal', new BufferAttribute(sNor, 3)); sGeo.setIndex(sIdx)
  const sMat = new MeshPhysicalMaterial({ color: '#F29CB7', roughness: 1, sheen: 1, sheenRoughness: 0.8, sheenColor: new Color('#F8CCD8') })
  const strand = new Mesh(sGeo, sMat); strand.frustumCulled = false; scene.add(strand)
  const T = new Vector3(), Nn = new Vector3(), B = new Vector3(), REF = new Vector3(0, 0, 1)
  const THICK = 0.034
  const writeStrand = () => {
    const cnt = rope.n
    sGeo.setDrawRange(0, (cnt - 1) * RADIAL * 6)
    for (let i = 0; i < cnt; i++) {
      const a = rope.p[Math.max(0, i - 1)], b = rope.p[Math.min(cnt - 1, i + 1)]
      T.subVectors(b, a).normalize()
      // parallel-transport frame (no flips when the yarn coils)
      if (i === 0) { Nn.crossVectors(T, REF); if (Nn.lengthSq() < 1e-4) Nn.set(1, 0, 0) } else { Nn.addScaledVector(T, -Nn.dot(T)) }
      Nn.normalize()
      B.crossVectors(T, Nn).normalize()
      const f = Math.min(1, (cnt - 1 - i) / 24)
      const rad = LOOSE_RADIUS + (THICK - LOOSE_RADIUS) * f * Math.min(1, Math.max(0, (cnt - 24) / 8))
      for (let j = 0; j < RADIAL; j++) {
        const ph = (j / RADIAL) * Math.PI * 2, c = Math.cos(ph), s = Math.sin(ph)
        const nx = Nn.x * c + B.x * s, ny = Nn.y * c + B.y * s, nz = Nn.z * c + B.z * s
        const k = (i * RADIAL + j) * 3
        sPos[k] = rope.p[i].x + nx * rad; sPos[k + 1] = rope.p[i].y + ny * rad; sPos[k + 2] = rope.p[i].z + nz * rad
        sNor[k] = nx; sNor[k + 1] = ny; sNor[k + 2] = nz
      }
    }
    sGeo.attributes.position.needsUpdate = true; sGeo.attributes.normal.needsUpdate = true
    sGeo.computeBoundingSphere()
  }
  writeStrand()

  // halo dust
  let fibres = opts.low ? 0 : 320
  let halo: Points | null = null
  const haloMat = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float aSeed; uniform float uTime; uniform float uPx; varying float vA;
      void main(){ vec3 p = position; float t = uTime * (0.15 + aSeed * 0.25) + aSeed * 40.0;
        p += vec3(sin(t), cos(t * 1.3), sin(t * 0.7)) * 0.07;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = (2.0 + aSeed * 3.5) * uPx * (3.0 / -mv.z) * (0.6 + 0.4 * sin(t * 3.0)); vA = 0.35 + 0.5 * aSeed; }`,
    fragmentShader: `varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); if (d > 0.5) discard;
        gl_FragColor = vec4(mix(vec3(0.953, 0.918, 0.827), vec3(0.949, 0.612, 0.718), step(0.6, vA)), vA * (1.0 - d * 2.0)); }`,
  })
  const haloGeo = new BufferGeometry()
  if (fibres) {
    const pos = new Float32Array(fibres * 3), seed = new Float32Array(fibres)
    for (let i = 0; i < fibres; i++) {
      const r = 1.15 + Math.random() * 0.75, a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1)
      pos[i * 3] = r * Math.sin(b) * Math.cos(a); pos[i * 3 + 1] = r * Math.cos(b); pos[i * 3 + 2] = r * Math.sin(b) * Math.sin(a); seed[i] = Math.random()
    }
    haloGeo.setAttribute('position', new BufferAttribute(pos, 3)); haloGeo.setAttribute('aSeed', new BufferAttribute(seed, 1))
    halo = new Points(haloGeo, haloMat); scene.add(halo)
  }

  // sizing
  const resize = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); kick()
  }
  const ro = new ResizeObserver(resize); ro.observe(host)

  // state
  const s = { vy: 0, vx: 0, tiltX: 0, tiltY: 0, tx: 0, ty: 0, mode: 'none' as 'none' | 'press' | 'hold' | 'ball' | 'strand', pressT: 0, holdT: 0, kb: false, wasHolding: false, maxed: false, bucket: 0, reelTarget: rope.base, keep: 0, wasOut: false, stillOpen: false, lx: 0, ly: 0, moved: 0, idle: 0, intro: still ? 1 : 0, burst: 0, burstV: 0, ready: false, t: 0, hsq: 0 as number | undefined }
  const ray = new Raycaster(), ndc = new Vector2(), plane = new Plane(new Vector3(0, 0, 1), -0.45), hit = new Vector3()
  const toNdc = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1) }
  const strandHit = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect(); const v = new Vector3()
    let best = 1e9, idx = -1
    for (let i = 1; i < rope.n - 1; i++) {
      v.copy(rope.p[i]).project(camera)
      const d = Math.hypot(((v.x + 1) / 2) * r.width + r.left - e.clientX, ((1 - v.y) / 2) * r.height + r.top - e.clientY)
      if (d < best) { best = d; idx = i }
    }
    return best < 18 ? idx : -1
  }

  // reduced motion: a press toggles a static half-unravelled pose (pile settled synchronously)
  const toggleStill = () => {
    s.stillOpen = !s.stillOpen
    rope.setCount(s.stillOpen ? rope.base + Math.floor((rope.max - rope.base) / 2) : rope.base)
    for (let i = 0; i < 240; i++) rope.step(1 / 60, 0)
    kick()
  }
  const down = (e: PointerEvent) => {
    s.idle = 0; s.lx = e.clientX; s.ly = e.clientY; s.moved = 0
    const i = strandHit(e)
    if (still && i <= 0) { toggleStill(); return }
    if (i > 0) { s.mode = 'strand'; rope.grab = i; canvas.style.cursor = 'grabbing' } else { s.mode = 'press'; s.pressT = 0; canvas.style.cursor = 'grabbing' }
    canvas.setPointerCapture(e.pointerId); kick()
  }
  const move = (e: PointerEvent) => {
    if (s.mode === 'none') { canvas.style.cursor = strandHit(e) > 0 ? 'grab' : 'grab'; return }
    const dx = e.clientX - s.lx, dy = e.clientY - s.ly
    s.lx = e.clientX; s.ly = e.clientY; s.moved += Math.abs(dx) + Math.abs(dy); s.idle = 0
    if (s.mode === 'press') { if (s.moved < 6) return; s.mode = 'ball' }
    if (s.mode === 'hold') return
    if (s.mode === 'strand') {
      toNdc(e); ray.setFromCamera(ndc, camera)
      if (ray.ray.intersectPlane(plane, hit)) rope.grabTarget.copy(hit)
    } else {
      s.vy = MathUtils.clamp(dx * 0.35, -14, 14); s.vx = MathUtils.clamp(dy * 0.35, -14, 14)
      ball.rotation.y += dx * 0.012; ball.rotation.x += dy * 0.012
    }
    kick()
  }
  const up = (e: PointerEvent) => {
    if (s.mode === 'none') return
    if ((s.mode === 'ball' || s.mode === 'press') && s.moved < 5) s.burstV = 1
    if (s.mode === 'strand') rope.grab = -1
    s.mode = 'none'; canvas.style.cursor = 'grab'
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId)
    kick()
  }
  const tilt = (e: PointerEvent) => { s.ty = (e.clientX / window.innerWidth - 0.5) * 0.7; s.tx = (e.clientY / window.innerHeight - 0.5) * 0.5; s.idle = 0 }
  canvas.style.cursor = 'grab'
  canvas.style.userSelect = 'none'; (canvas.style as unknown as Record<string, string>).webkitTouchCallout = 'none'
  const noMenu = (e: Event) => e.preventDefault()
  canvas.addEventListener('contextmenu', noMenu)
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
  window.addEventListener('pointermove', tilt, { passive: true })

  // frame loop
  let raf = 0, last = 0, accTime = 0, accN = 0, adapted = false
  const step = (dt: number) => {
    s.t += dt
    uniforms.uTime.value = s.t; haloMat.uniforms.uTime.value = still ? 0 : s.t
    if (still) {
      uniforms.uIntro.value = 1; uniforms.uUnwind.value = 0
      const u0 = rope.u; rope.ballR = 1 - 0.34 * u0; uniforms.uPeel.value = u0; ball.scale.setScalar(rope.ballR); yarnState.u = u0
      rope.step(dt, 0)
    } else {
      s.intro = Math.min(1, s.intro + dt / 2.4); uniforms.uIntro.value = s.intro
      s.idle += dt
      if (s.idle > 9) { s.vy += 3.2; s.idle = 0 }
      const decay = Math.exp(-dt * 1.6)
      if (s.mode !== 'ball') { s.vy *= decay; s.vx *= decay }
      ball.rotation.y += (0.28 + s.vy + scroll.velocity * 0.0016) * dt
      ball.rotation.x += s.vx * dt
      s.tiltX += (s.tx - s.tiltX) * Math.min(1, dt * 3); s.tiltY += (s.ty - s.tiltY) * Math.min(1, dt * 3)
      if (s.mode !== 'ball') ball.rotation.x += (s.tiltX - ball.rotation.x) * 0.9 * dt
      ball.rotation.z = MathUtils.damp(ball.rotation.z, -0.16 + s.tiltY * 0.35, 4, dt)
      // roll and thin out as the hero scrolls away: the ball becomes the thread
      const hp = scroll.heroProgress
      outer.rotation.x = hp * 1.3
      uniforms.uUnwind.value = hp
      const sq = 1 - Math.min(Math.abs(scroll.velocity) / 9000, 0.06)
      // hold-to-unravel
      if (s.mode === 'press') { s.pressT += dt; if (s.pressT > 0.18 && s.moved < 6 && s.intro >= 1) s.mode = 'hold' }
      if (s.mode === 'hold' && hp > 0.3) s.mode = 'none'
      const holding = (s.mode === 'hold' || s.kb) && s.intro >= 1 && hp <= 0.3
      if (holding && !s.wasHolding) { s.holdT = 0; s.keep = 0; s.reelTarget = rope.max; opts.onUnravel?.('start') }
      if (!holding && s.wasHolding) { s.reelTarget = rope.base + 6; s.keep = 2.5 }
      s.wasHolding = holding
      if (holding) {
        s.holdT += dt
        const e = Math.min(1, s.holdT / 0.6)
        const rate = 34 * e * e
        rope.feed(rate, dt); s.wasOut = true
        s.vy = MathUtils.lerp(s.vy, -2.5 - rate * 0.07, Math.min(1, dt * 6)) // ball spins backwards as yarn leaves
        const bucket = Math.floor(rope.u / 0.04)
        if (bucket > s.bucket) { s.burstV = Math.max(s.burstV, 0.25); if (navigator.vibrate) navigator.vibrate(6) }
        s.bucket = bucket
        if (!s.maxed && rope.u > 0.97) { s.maxed = true; opts.onUnravel?.('max') }
      } else {
        if (rope.n > s.reelTarget) { rope.reel(95, dt); s.vy += 6 * dt }
        else if (rope.n > rope.base) { s.keep -= dt; if (s.keep <= 0) s.reelTarget = rope.base }
        else if (s.wasOut) { s.wasOut = false; s.maxed = false; s.bucket = 0; opts.onUnravel?.('rewound') }
      }
      const u = rope.u
      yarnState.u = u; uniforms.uPeel.value = u
      const R = 1 - 0.34 * u
      rope.ballR = R
      const hs = holding ? 1 : 0
      s.hsq = (s.hsq ?? 0) + (hs - (s.hsq ?? 0)) * Math.min(1, dt * 8)
      const base = (1 - 0.08 * hp) * R
      ball.scale.set(base * (1 + (1 - sq) * 0.6 + 0.04 * s.hsq), base * sq * (1 - 0.06 * s.hsq), base * (1 + (1 - sq) * 0.6 + 0.04 * s.hsq))
      s.burst += s.burstV * dt * 6; s.burstV -= (s.burst * 40 + s.burstV * 7) * dt
      uniforms.uBurst.value = Math.max(0, s.burst)
      rope.step(dt, s.t)
    }
    camObj.copy(camera.position); ball.worldToLocal(camObj)
    fib.mat.uniforms.uCam.value.copy(camObj); fib.mat.uniforms.uTime.value = s.t
    fib.mat.uniforms.uBurst.value = uniforms.uBurst.value; fib.mat.uniforms.uVis.value = still ? 1 : (1 - scroll.heroProgress) * Math.min(1, s.intro * 1.6)
    writeStrand()
  }
  const frame = (t: number) => {
    raf = 0
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t
    step(dt)
    renderer.render(scene, camera)
    if (!s.ready) { s.ready = true; opts.onReady() }
    // adaptive quality
    if (!adapted && !still && dt < 0.25) {
      accTime += dt; accN++
      if (accN >= 90) { if (accTime / accN > 0.026) { adapted = true; maxDpr = 1; renderer.setPixelRatio(1); haloMat.uniforms.uPx.value = 1; if (halo) haloGeo.setDrawRange(0, Math.floor(fibres / 2)) } else { accTime = 0; accN = 0 } }
    }
    if (active && !still && !disposed) raf = requestAnimationFrame(frame)
    else if (rope.grab > 0 || s.mode !== 'none' || rope.n > rope.base || s.kb) raf = requestAnimationFrame(frame)
  }
  function kick() { if (!raf && !disposed) { last = 0; raf = requestAnimationFrame(frame) } }
  resize()
  if (active && !still) kick()
  else kick() // always paint one frame

  return {
    setActive(v) {
      active = v
      if (!v) { rope.setCount(rope.base); s.reelTarget = rope.base; s.mode = 'none'; s.kb = false; yarnState.u = 0 }
      if (v) kick()
    },
    hold(on) {
      if (still) { if (on) toggleStill(); return }
      s.kb = on; if (on) kick()
    },
    setStill(v) { still = v; if (v) { s.intro = 1 } kick() },
    dispose() {
      disposed = true; cancelAnimationFrame(raf); ro.disconnect()
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up)
      window.removeEventListener('pointermove', tilt); canvas.removeEventListener('contextmenu', noMenu)
      fib.geo.dispose(); fib.mat.dispose(); geo.dispose(); material.dispose(); coreG.dispose(); coreM.dispose(); sGeo.dispose(); sMat.dispose(); haloGeo.dispose(); haloMat.dispose()
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove()
    },
  }
}
