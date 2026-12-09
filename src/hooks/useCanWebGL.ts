// Decides whether we should mount the 3D yarn ball at all.
export function canRunWebGL(): boolean {
  try {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number }
    if (nav.connection?.saveData) return false
    if ((nav.hardwareConcurrency ?? 4) < 4) return false
    if ((nav.deviceMemory ?? 4) < 4) return false
    const wide = window.matchMedia('(min-width: 768px)').matches
    const fine = window.matchMedia('(pointer: fine)').matches
    if (!wide && !fine) return false
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}
