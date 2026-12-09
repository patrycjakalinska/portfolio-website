function reknit(e: { currentTarget: SVGSVGElement }) {
  const el = e.currentTarget
  if (!el.classList.contains('is-knit')) return
  el.classList.remove('is-knit')
  void el.getBoundingClientRect() // restart the knit animation
  requestAnimationFrame(() => el.classList.add('is-knit'))
}

export default function Swatch() {
  return (
    <svg className="swatch" viewBox="0 0 175 175" fill="none" role="button" tabIndex={0} aria-label="Knitted swatch: press to re-knit it"
      onClick={reknit} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reknit(e) } }}>
      <defs><clipPath id="knit-clip"><rect className="knit-mask" x="0" y="40" width="175" height="135" style={{ transformBox: 'fill-box', transformOrigin: 'top' }} /></clipPath><pattern id="stitch" width="14" height="16" patternUnits="userSpaceOnUse"><path d="M7 15C4 12-1 4 2 2c3-2 4 4 5 8 1-4 2-10 5-8 3 2-2 10-5 13Z" stroke="currentColor" strokeWidth="1.15" /></pattern></defs>
      <path d="M143 0c0 18 19 13 19 36 0 17-14 15-22 17" stroke="currentColor" strokeWidth="1.5" />
      <g transform="rotate(-10 90 94)" clipPath="url(#knit-clip)">
        <rect x="31" y="49" width="112" height="81" rx="5" fill="url(#stitch)" stroke="currentColor" strokeWidth="1.5" />
        <path d="m35 130-4 15m15-15-3 16m15-16-3 14m15-14-2 16m15-16-1 15m14-15v16m13-16 1 14m12-14 3 15m10-15 4 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </svg>
  )
}
