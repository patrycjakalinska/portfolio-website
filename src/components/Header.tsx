import { contact, site } from '../content'
import { setPref, usePrefs } from '../lib/prefs'
import { Arrow } from './Icons'

const nav = [['Work', 'work'], ['Projects', 'projects'], ['Off the clock', 'off-the-clock'], ['Contact', 'contact']]

export default function Header() {
  const { contrast, paused } = usePrefs()
  return (
    <header className="header">
      <nav aria-label="Main navigation" className="header-nav">
        {nav.map(([label, id]) => <a key={id} href={`#${id}`}>{label}</a>)}
      </nav>
      <a className="monogram" href="#top" aria-label={`${site.monogram}, ${site.name}: back to top`}>{site.monogram}<span aria-hidden="true">✳</span></a>
      <div className="header-actions">
        <a className="button magnetic" href={`mailto:${contact.email}`}>Say hi <Arrow /></a>
        <button className="contrast" aria-label="Pause animations" aria-pressed={paused} onClick={() => setPref('paused', !paused)} title="Pause animations">
          <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">{paused ? <path d="M8 5v14l11-7Z" fill="currentColor" /> : <path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" />}</svg>
        </button>
        <button className="contrast" aria-label="High contrast" aria-pressed={contrast} onClick={() => setPref('contrast', !contrast)} title="High contrast">
          <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" /></svg>
        </button>
      </div>
    </header>
  )
}
