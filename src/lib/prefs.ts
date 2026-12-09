import { useSyncExternalStore } from 'react'

// Tiny external store for user preferences. Persisted, applied to <html>.
type Prefs = { contrast: boolean; paused: boolean }
const KEY = 'cy-prefs'
const listeners = new Set<() => void>()
const mqReduce = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
const mqContrast = typeof window !== 'undefined' ? window.matchMedia('(prefers-contrast: more)') : null

function load(): Prefs {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { contrast: false, paused: false, ...JSON.parse(raw) }
  } catch { /* storage blocked */ }
  return { contrast: !!mqContrast?.matches, paused: false }
}

let prefs: Prefs = load()
let snapshot = prefs

function apply() {
  const root = document.documentElement
  if (prefs.contrast) root.dataset.contrast = 'high'
  else delete root.dataset.contrast
  const still = prefs.paused || !!mqReduce?.matches
  root.dataset.motion = still ? 'off' : 'on'
}

function emit() {
  snapshot = { ...prefs }
  apply()
  listeners.forEach((l) => l())
}

export function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]) {
  prefs = { ...prefs, [key]: value }
  try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch { /* ignore */ }
  emit()
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => { listeners.delete(cb) }
}

if (typeof window !== 'undefined') {
  apply()
  mqReduce?.addEventListener('change', emit)
  mqContrast?.addEventListener('change', () => { try { if (!localStorage.getItem(KEY)) { prefs = { ...prefs, contrast: !!mqContrast?.matches }; emit() } } catch { /* ignore */ } })
}

export const usePrefs = () => useSyncExternalStore(subscribe, () => snapshot, () => snapshot)
const subReduce = (cb: () => void) => { mqReduce?.addEventListener('change', cb); return () => mqReduce?.removeEventListener('change', cb) }
/** true when animation is allowed: no OS reduced-motion and not paused by the user */
export const useMotionOk = () => {
  const p = usePrefs()
  const reduced = useSyncExternalStore(subReduce, () => !!mqReduce?.matches, () => false)
  return !p.paused && !reduced
}
export const motionOk = () => !prefs.paused && !mqReduce?.matches
