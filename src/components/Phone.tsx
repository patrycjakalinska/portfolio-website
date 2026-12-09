import { useEffect, useMemo, useState } from 'react'
import { Photo, Spark } from './Icons'

const TOTAL = 60
const KEY = 'cy-row'

/** A tiny working Loop & Purl: tap the row counter, the bar fills, at the last row it bursts into stitches. */
export default function Phone({ image }: { image: string }) {
  const [row, setRow] = useState(24)
  const [pop, setPop] = useState(0)
  const [burst, setBurst] = useState(0)

  useEffect(() => {
    try { const v = Number(localStorage.getItem(KEY)); if (v >= 0 && v <= TOTAL && localStorage.getItem(KEY) !== null) setRow(v) } catch { /* ignore */ }
  }, [])
  const set = (v: number) => {
    const next = Math.max(0, Math.min(TOTAL, v))
    setRow(next); setPop((p) => p + 1)
    if (next === TOTAL && row !== TOTAL) setBurst((b) => b + 1)
    try { localStorage.setItem(KEY, String(next)) } catch { /* ignore */ }
  }
  const done = row === TOTAL
  const bits = useMemo(() => Array.from({ length: 26 }, (_, i) => ({
    dx: Math.cos(i * 2.4) * (50 + (i * 37) % 70), dy: -30 - ((i * 53) % 90), r: (i * 97) % 360, c: i % 3,
  })), [])

  return (
    <div className="phone-stage">
      <Spark className="phone-spark" />
      <div className="phone">
        <div className="phone-notch" aria-hidden="true" /><span className="phone-time" aria-hidden="true">9:41</span>
        <strong aria-hidden="true">loop & purl<span> ✿</span></strong>
        <div className="phone-photo" aria-hidden="true"><Photo src={image} alt="" width={140} height={81} /></div>
        <div className="phone-progress">
          <b aria-hidden="true">Sunday Scarf</b>
          <span aria-hidden="true">ROW {row} / {TOTAL}</span>
          <i aria-hidden="true"><u style={{ transform: `scaleX(${row / TOTAL})` }} /></i>
        </div>
        <div className="phone-controls">
          <button type="button" className="phone-btn" onClick={() => set(row - 1)} disabled={row === 0} aria-label="Remove a row">−</button>
          <b key={pop} className="phone-count" aria-hidden="true">{row}</b>
          {done
            ? <button type="button" className="phone-btn phone-bind" onClick={() => set(0)}>Bind off ✿</button>
            : <button type="button" className="phone-btn" onClick={() => set(row + 1)} aria-label="Add a row">+</button>}
        </div>
        <span className="visually-hidden" role="status">Row {row} of {TOTAL} on the Sunday Scarf{done ? '. Finished!' : ''}</span>
        {burst > 0 && <div key={burst} className="phone-confetti" aria-hidden="true">
          {bits.map((b, i) => <i key={i} className={`bit c${b.c}`} style={{ ['--dx' as string]: `${b.dx}px`, ['--dy' as string]: `${b.dy}px`, ['--r' as string]: `${b.r}deg` }} />)}
        </div>}
      </div>
      <span className="phone-note" aria-hidden="true">a little progress<br />is still progress ↗</span>
    </div>
  )
}
