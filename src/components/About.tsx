import { about } from '../content'
import { Label, Photo, Spark } from './Icons'

function Contours() {
  return (
    <svg className="contours" viewBox="0 0 480 480" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1">
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} className="contour" style={{ ["--i" as string]: i }} transform={`translate(${i * 14} ${i * 9}) scale(${1 - i * 0.057})`} d="M40 162C75 71 194 5 301 31c110 27 136 88 131 161-4 63 31 109 4 176-26 65-138 97-229 82C107 434 11 398 17 320c5-62-6-83 23-158Z" />)}
      </g>
    </svg>
  )
}

function Rich({ text }: { text: string }) {
  return <>{text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}</>
}

export default function About() {
  return (
    <section id="about" className="section about-grid" aria-labelledby="about-title">
      <div className="portrait-wrap" data-reveal>
        <Contours />
        <Photo src={about.photo} alt={about.photoAlt} width={640} height={700} />
        <Spark className="portrait-spark" />
      </div>
      <div>
        <Label>/About</Label>
        <h2 id="about-title" className="section-title" data-split>HI, I’M<br />PATRYCJA.</h2>
        <div className="copy about-copy" data-reveal>
          {about.paragraphs.map((p) => <p key={p}><Rich text={p} /></p>)}
        </div>
        <ul className="pill-list" aria-label="Skills">
          {about.skills.map((s) => <li className="pill" data-pill key={s}>{s}</li>)}
        </ul>
      </div>
    </section>
  )
}
