import { contact, site } from '../content'
import { Label } from './Icons'
import Swatch from './Swatch'

export default function Contact() {
  return (
    <footer id="contact" className="section footer" aria-labelledby="contact-title">
      <Label>/04 — Contact</Label>
      <h2 id="contact-title" className="section-title" data-split>LET’S MAKE<br />SOMETHING.</h2>
      <a className="email magnetic" href={`mailto:${contact.email}`}>{contact.email}</a>
      <Swatch />
      <div className="footer-bottom">
        <div className="socials">{contact.socials.map((s) => <a key={s.label} href={s.url} target="_blank" rel="noreferrer">{s.label} ↗</a>)}</div>
        <span>© {new Date().getFullYear()} {site.name.toUpperCase()}</span>
        <a href="#top">BACK TO TOP ↑</a>
      </div>
    </footer>
  )
}
