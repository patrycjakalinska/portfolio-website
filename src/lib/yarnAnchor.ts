// Shared by the 3D scene and the SVG thread so the two join exactly.
// Pure math (no three import) so the thread works before/without WebGL.
export const CAM = { fov: 35, z: 5.2 }
const TAN = Math.tan((CAM.fov * Math.PI) / 360)

/** loose strand control points in world space: starts on the ball, ends at LOOSE_END */
export const LOOSE_POINTS: [number, number, number][] = [
  [0.78, -0.52, 0.52], [1.02, -0.66, 0.5], [1.24, -0.72, 0.4], [1.42, -0.9, 0.3],
]
export const LOOSE_END = LOOSE_POINTS[LOOSE_POINTS.length - 1]
export const LOOSE_RADIUS = 0.017

/** The stage is the poster-sized box; the canvas is 140% of it, centred. Returns CSS px relative to the stage's own page position. */
export function worldToPage(stage: DOMRect, scrollX: number, scrollY: number, p: [number, number, number]) {
  const size = stage.width * 1.4
  const cx = stage.left + stage.width / 2 + scrollX
  const cy = stage.top + stage.height / 2 + scrollY
  const k = 1 / ((CAM.z - p[2]) * TAN)
  return { x: cx + p[0] * k * (size / 2), y: cy - p[1] * k * (size / 2) }
}
/** world units → px at the ball's depth */
export const pxPerUnit = (stage: DOMRect) => (stage.width * 1.4) / (2 * CAM.z * TAN)
