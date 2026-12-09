import { useState } from 'react'
import { crafts } from '../content'
import type { CraftType } from '../types'
import Dialog from './Dialog'
import { Label, Photo } from './Icons'

const types: { id: CraftType; label: string }[] = [{ id: 'knit', label: 'Knit' }, { id: 'crochet', label: 'Crochet' }, { id: 'draw', label: 'Draw' }]

export default function OffTheClock() {
  const [filter, setFilter] = useState<CraftType | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const shown = crafts.filter((c) => !filter || c.type === filter)
  const cur = open !== null ? shown[open] : null
  const step = (d: number) => setOpen((o) => (o === null ? o : (o + d + shown.length) % shown.length))
  return (
    <section id="off-the-clock" className="section" aria-labelledby="craft-title">
      <div className="section-heading">
        <div><Label>/03 — Off the clock</Label><h2 id="craft-title" className="section-title" data-split>MADE BY HAND</h2></div>
        <div className="filters" role="group" aria-label="Filter handmade work">
          {types.map((t) => <button key={t.id} className="pill filter" aria-pressed={filter === t.id} onClick={() => { setFilter(filter === t.id ? null : t.id); setOpen(null) }}>{t.label}</button>)}
        </div>
      </div>
      <p className="visually-hidden" role="status">Showing {shown.length} {shown.length === 1 ? 'piece' : 'pieces'}{filter ? `, filtered by ${filter}` : ''}</p>
      <ul className="craft-grid" data-reveal>
        {shown.map((c, i) => (
          <li key={c.title} className="craft-card">
            <button type="button" className="craft-btn" onClick={() => setOpen(i)} aria-label={`Open photo: ${c.title}`}>
              <span className="pin" aria-hidden="true" />
              <Photo src={c.image} alt={c.alt} width={420} height={400} />
              <span className="craft-caption"><span>{c.type.toUpperCase()} / </span>{c.title}</span>
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={open !== null} onClose={() => setOpen(null)} labelledBy="craft-dialog-title" className="lightbox">
        {cur && (
          <div onKeyDown={(e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) }}>
            <Label>{cur.type.toUpperCase()} / {open! + 1} of {shown.length}</Label>
            <h2 id="craft-dialog-title" className="lightbox-title">{cur.title}</h2>
            <Photo className="dialog-img" src={cur.image} alt={cur.alt} width={800} height={760} />
            <p className="copy">{cur.caption}</p>
            {shown.length > 1 && <div className="lightbox-nav"><button className="pill filter" onClick={() => step(-1)}>← Previous</button><button className="pill filter" onClick={() => step(1)}>Next →</button></div>}
          </div>
        )}
      </Dialog>
    </section>
  )
}
