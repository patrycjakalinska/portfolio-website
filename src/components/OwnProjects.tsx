import { ownProjects } from '../content'
import { Arrow, Label, Spark } from './Icons'
import Phone from './Phone'

export default function OwnProjects() {
  const featured = ownProjects.find((p) => p.featured) ?? ownProjects[0]
  const others = ownProjects.filter((p) => p !== featured)
  return (
    <section id="projects" className="section" aria-labelledby="projects-title">
      <div className="section-heading">
        <div><Label>/02 — Own projects</Label><h2 id="projects-title" className="section-title" data-split>SIDE QUESTS</h2></div>
        <p className="section-aside">Ideas I couldn’t<br className="hide-sm" /> leave in the notebook.</p>
      </div>
      <article className="featured two-col" data-reveal>
        <div className="featured-copy">
          <span className="eyebrow">01 / {featured.tagline}</span>
          <h3>{featured.name}</h3>
          <p>{featured.description}</p>
          <ul className="pill-list" aria-label="Tech stack">{featured.stack.map((s) => <li className="pill" key={s}>{s}</li>)}</ul>
          <a className="button featured-cta magnetic" href={featured.url} target="_blank" rel="noreferrer">View project <Arrow /><span className="visually-hidden">: {featured.name}</span></a>
        </div>
        <Phone image={featured.images[0] ?? '/images/knit.webp'} />
      </article>
      <div className="card-grid">
        {others.map((p, i) => (
          <a className="project-card" key={p.name} href={p.url} target="_blank" rel="noreferrer" data-reveal>
            <span className="eyebrow">0{i + 2} / {p.tagline}</span>
            <span className="project-card-name">{p.name}</span>
            <span className="copy">{p.description}</span>
            {i === 0 ? <Spark className="card-mark" /> : <span className="card-mark type-mark" aria-hidden="true">Aa</span>}
            <Arrow className="card-arrow" />
          </a>
        ))}
      </div>
    </section>
  )
}
