import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Group, MathUtils, MeshStandardMaterial, Points, ShaderMaterial, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { scroll } from '../lib/scrollState'
import { LOOSE_POINTS, LOOSE_RADIUS } from '../lib/yarnAnchor'
import { buildYarn, QUALITY } from './yarnGeometry'
import { createYarnMaterial } from './yarnMaterial'

interface Props { active: boolean; still: boolean; low: boolean; onReady: () => void }

function Ball({ still, low, onReady }: { still: boolean; low: boolean; onReady: () => void }) {
  const group = useRef<Group>(null)
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const geo = useMemo(() => buildYarn(low ? QUALITY.low : QUALITY.high), [low])
  const { material, uniforms } = useMemo(() => createYarnMaterial(), [])
  const core = useMemo(() => ({ g: new SphereGeometry(0.9, 40, 28), m: new MeshStandardMaterial({ color: new Color('#F29CB7').multiplyScalar(0.78), roughness: 1 }) }), [])
  useEffect(() => () => { geo.dispose(); material.dispose(); core.g.dispose(); core.m.dispose() }, [geo, material, core])

  const st = useRef({ vy: 0, vx: 0, tiltX: 0, tiltY: 0, targetX: 0, targetY: 0, dragging: false, lastX: 0, lastY: 0, moved: 0, idle: 0, intro: still ? 1 : 0, burst: 0, burstV: 0, ready: false })

  useEffect(() => {
    const el = gl.domElement
    const s = st.current
    const down = (e: PointerEvent) => { s.dragging = true; s.lastX = e.clientX; s.lastY = e.clientY; s.moved = 0; s.idle = 0; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing' }
    const move = (e: PointerEvent) => {
      if (!s.dragging) return
      const dx = e.clientX - s.lastX, dy = e.clientY - s.lastY
      s.lastX = e.clientX; s.lastY = e.clientY; s.moved += Math.abs(dx) + Math.abs(dy)
      s.vy = MathUtils.clamp(dx * 0.35, -14, 14); s.vx = MathUtils.clamp(dy * 0.35, -14, 14)
      s.idle = 0
      if (group.current) { group.current.rotation.y += dx * 0.012; group.current.rotation.x += dy * 0.012; invalidate() }
    }
    const up = (e: PointerEvent) => {
      if (!s.dragging) return
      s.dragging = false; el.style.cursor = 'grab'
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
      if (s.moved < 5) s.burstV = 1 // click: ruffle the fibres
      invalidate()
    }
    const tilt = (e: PointerEvent) => { s.targetY = (e.clientX / window.innerWidth - 0.5) * 0.7; s.targetX = (e.clientY / window.innerHeight - 0.5) * 0.5; s.idle = 0 }
    el.style.cursor = 'grab'
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
    if (!still) window.addEventListener('pointermove', tilt, { passive: true })
    return () => {
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up)
      window.removeEventListener('pointermove', tilt)
    }
  }, [gl, invalidate, still])

  useEffect(() => { if (still) { uniforms.uIntro.value = 1; invalidate() } }, [still, uniforms, invalidate])

  useFrame((state, dtRaw) => {
    const g = group.current
    if (!g) return
    const s = st.current
    const dt = Math.min(dtRaw, 0.05)
    uniforms.uTime.value = state.clock.elapsedTime
    if (still) {
      uniforms.uIntro.value = 1
    } else {
      s.intro = Math.min(1, s.intro + dt / 2.4)
      uniforms.uIntro.value = s.intro
      s.idle += dt
      if (s.idle > 9) { s.vy += 3.2; s.idle = 0 } // gentle nudge when left alone
      // inertia
      const decay = Math.exp(-dt * 1.6)
      if (!s.dragging) { s.vy *= decay; s.vx *= decay }
      const spin = 0.28 + s.vy + scroll.velocity * 0.0016
      g.rotation.y += spin * dt
      g.rotation.x += s.vx * dt
      // ease x back toward the pointer tilt, so drag-spin does not leave it upside down
      s.tiltX += (s.targetX - s.tiltX) * Math.min(1, dt * 3); s.tiltY += (s.targetY - s.tiltY) * Math.min(1, dt * 3)
      if (!s.dragging) g.rotation.x += ((s.tiltX - g.rotation.x) * 0.9) * dt
      g.rotation.z = MathUtils.damp(g.rotation.z, -0.16 + s.tiltY * 0.35, 4, dt)
      // squash on fast scroll
      const sq = 1 - Math.min(Math.abs(scroll.velocity) / 9000, 0.06)
      g.scale.set(1 + (1 - sq) * 0.6, sq, 1 + (1 - sq) * 0.6)
      // burst spring
      s.burst += s.burstV * dt * 6; s.burstV -= (s.burst * 40 + s.burstV * 7) * dt
      uniforms.uBurst.value = Math.max(0, s.burst)
    }
    if (!s.ready) { s.ready = true; onReady() }
  })

  return (
    <group ref={group} rotation={[0.35, 0.4, -0.16]}>
      <mesh geometry={geo} material={material} />
      <mesh geometry={core.g} material={core.m} />
    </group>
  )
}

/** the one strand that leaves the ball; the SVG thread continues from its tip */
function LooseStrand() {
  const { geo, mat } = useMemo(() => {
    const curve = new CatmullRomCurve3(LOOSE_POINTS.map((p) => new Vector3(...p)), false, 'centripetal')
    return { geo: new TubeGeometry(curve, 48, LOOSE_RADIUS, 8, false), mat: new MeshStandardMaterial({ color: '#F29CB7', roughness: 1 }) }
  }, [])
  useEffect(() => () => { geo.dispose(); mat.dispose() }, [geo, mat])
  return <mesh geometry={geo} material={mat} />
}

/** loose fibres / sparkle dust drifting around the ball (desktop only) */
function Halo({ count, still }: { count: number; still: boolean }) {
  const ref = useRef<Points>(null)
  const { geo, mat } = useMemo(() => {
    const pos = new Float32Array(count * 3), seed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const r = 1.15 + Math.random() * 0.75, a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1)
      pos[i * 3] = r * Math.sin(b) * Math.cos(a); pos[i * 3 + 1] = r * Math.cos(b); pos[i * 3 + 2] = r * Math.sin(b) * Math.sin(a)
      seed[i] = Math.random()
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(pos, 3))
    geo.setAttribute('aSeed', new BufferAttribute(seed, 1))
    const mat = new ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uPx: { value: 1 } },
      vertexShader: `attribute float aSeed; uniform float uTime; uniform float uPx; varying float vA;
        void main(){ vec3 p = position; float t = uTime * (0.15 + aSeed * 0.25) + aSeed * 40.0;
          p += vec3(sin(t), cos(t * 1.3), sin(t * 0.7)) * 0.07;
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = (2.0 + aSeed * 3.5) * uPx * (3.0 / -mv.z) * (0.6 + 0.4 * sin(t * 3.0)); vA = 0.35 + 0.5 * aSeed; }`,
      fragmentShader: `varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); if (d > 0.5) discard;
          gl_FragColor = vec4(mix(vec3(0.953, 0.918, 0.827), vec3(0.949, 0.612, 0.718), step(0.6, vA)), vA * (1.0 - d * 2.0)); }`,
    })
    return { geo, mat }
  }, [count])
  useEffect(() => () => { geo.dispose(); mat.dispose() }, [geo, mat])
  const px = useThree((s) => s.viewport.dpr)
  useFrame((state) => { mat.uniforms.uTime.value = still ? 0 : state.clock.elapsedTime; mat.uniforms.uPx.value = px })
  return <points ref={ref} geometry={geo} material={mat} />
}

/** Cheap adaptive quality: if the average frame time is poor, drop DPR. */
function Adaptive({ onDecline }: { onDecline: () => void }) {
  const acc = useRef({ t: 0, n: 0, done: false })
  useFrame((_, dt) => {
    const a = acc.current
    if (a.done || dt > 0.25) return
    a.t += dt; a.n++
    if (a.n >= 90) { if (a.t / a.n > 0.026) { a.done = true; onDecline() } else { a.t = 0; a.n = 0 } }
  })
  return null
}

export default function YarnScene({ active, still, low, onReady }: Props) {
  const [dpr, setDpr] = useState<[number, number]>([1, low ? 1.5 : 2])
  const [fibres, setFibres] = useState(low ? 0 : 320)
  return (
    <Canvas
      className="yarn-canvas"
      dpr={dpr}
      frameloop={active && !still ? 'always' : 'demand'}
      camera={{ fov: 35, position: [0, 0, 5.2] }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ touchAction: 'pan-y' }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.38} />
      <directionalLight position={[-3, 3.5, 4]} intensity={2.1} color="#F3EAD3" />
      <directionalLight position={[4, -1, -3]} intensity={1.5} color="#F29CB7" />
      <Ball still={still} low={low} onReady={onReady} />
      <LooseStrand />
      {fibres > 0 && <Halo count={fibres} still={still} />}
      {!still && <Adaptive onDecline={() => { setDpr([1, 1]); setFibres((f) => Math.floor(f / 2)) }} />}
    </Canvas>
  )
}
