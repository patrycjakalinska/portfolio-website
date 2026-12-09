// Shared by the 3D scene and the SVG thread so the two join exactly.
// Pure math, so the thread works before (and without) WebGL.

/** Geometry of the ball + loose strand, derived from the poster image's box (css px). */
export function anchorFor(stage: { width: number; height: number }) {
  const R = stage.width * 0.44
  return {
    R,
    /** where the strand ends, as an offset from the ball's home centre (css px, y down) */
    tip: { x: stage.width * 0.3, y: stage.width * 0.95 },
    /** where the strand leaves the ball at home */
    root: { x: stage.width * 0.22, y: stage.width * 0.38 },
  }
}
