import { site } from '../content'
import { Spark } from './Icons'
import YarnStage from './YarnStage'
import TypedLine from './TypedLine'

export default function Hero() {
  const [l1, l2] = site.headline
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-meta">
        <span><i /> {site.name.toUpperCase()}</span>
        <span>{site.tagline[0]}<br />{site.tagline[1]}</span>
      </div>
      <div className="hero-composition">
        <h1 id="hero-title" className="hero-title" data-split><span>{l1}</span><span>{l2}</span></h1>
        <YarnStage />
        <div className="hero-title hero-outline" aria-hidden="true"><span>{l1}</span><span>{l2}</span></div>
      </div>
      <span className="hero-sticker sticker-left" aria-hidden="true">✳ MADE<br />BY HAND</span>
      <span className="hero-sticker sticker-right" aria-hidden="true">100%<br />CURIOUS</span>
      <div className="hero-bottom">
        <a className="scroll-badge magnetic" href="#about" aria-label="SCROLL PULL THE THREAD, go to About">
          <svg viewBox="0 0 110 110" aria-hidden="true"><defs><path id="badge-circle" d="M55 55m-39 0a39 39 0 1 1 78 0a39 39 0 1 1-78 0" /></defs><text textLength="238"><textPath href="#badge-circle">SCROLL · PULL THE THREAD · </textPath></text></svg>
          <span aria-hidden="true">↓</span>
        </a>
        <TypedLine phrases={site.typed} />
        <div className="hero-index"><Spark /><span>01 / THE LOOSE END</span></div>
      </div>
    </section>
  )
}
