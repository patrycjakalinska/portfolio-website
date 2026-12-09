import { useRef, useState } from 'react'
import { clientProjects } from '../content'
import { useWorkHover } from '../hooks/useWorkHover'
import Dialog from './Dialog'
import { Arrow, Label, Photo } from './Icons'

export default function ClientWork() {
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState<number | null>(null)
  const list = useRef<HTMLUListElement>(null)
  useWorkHover(list)
  const item = open !== null ? clientProjects[open] : null
  return (
    <section id="work" className="section" aria-labelledby="work-title">
      <div className="section-heading work-heading">
        <div><Label>/01 — Client work</Label><h2 id="work-title" className="section-title" data-split>SELECTED WORK</h2></div>
        <p className="section-aside">A few things I’ve<br className="hide-sm" /> helped put together.</p>
      </div>
      <ul className="work-list" ref={list} data-reveal>
        {clientProjects.map((p, i) => (
          <li key={p.name} className={`work-item ${active === i ? 'is-preview' : ''}`} onMouseEnter={() => setActive(i)} >
            <button type="button" className="work-row" onFocus={() => setActive(i)} onClick={() => setOpen(i)} aria-label={`Open case study: ${p.name}, ${p.client}, ${p.year}`}>
              <span className="work-number" aria-hidden="true">0{i + 1}</span>
              <span className="work-name" data-scramble>{p.name}</span>
              <span className="work-client">{p.client}</span>
              <span className="work-role">{p.role}</span>
              <span className="work-year">{p.year}</span>
              <Arrow className="work-arrow" />
              <Photo className="work-thumb" src={p.image} alt="" width={120} height={80} />
            </button>
          </li>
        ))}
        <li className="floating-preview" aria-hidden="true" data-preview>
          <Photo src={clientProjects[active].image} alt="" width={262} height={170} />
        </li>
      </ul>
      <Dialog open={open !== null} onClose={() => setOpen(null)} labelledBy="work-dialog-title">
        {item && <>
          <Label>{item.role} / {item.year}</Label>
          <h2 id="work-dialog-title" className="section-title">{item.name}</h2>
          <p className="copy dialog-copy">{item.summary}</p>
          <Photo className="dialog-img" src={item.image} alt={item.alt} width={600} height={400} />
          <ul className="pill-list" aria-label="Tech stack">{item.stack.map((s) => <li className="pill" key={s}>{s}</li>)}</ul>
          <a className="button dialog-cta" href={item.url} target="_blank" rel="noreferrer">Visit {item.name} <Arrow /></a>
        </>}
      </Dialog>
    </section>
  )
}
