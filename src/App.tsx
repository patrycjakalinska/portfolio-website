import { useMagnetic } from './hooks/useMagnetic'
import { usePageMotion } from './hooks/usePageMotion'
import About from './components/About'
import ClientWork from './components/ClientWork'
import Contact from './components/Contact'
import Header from './components/Header'
import Hero from './components/Hero'
import Marquee from './components/Marquee'
import OffTheClock from './components/OffTheClock'
import OwnProjects from './components/OwnProjects'

export default function App() {
  usePageMotion()
  useMagnetic()
  return (
    <div className="site">
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main">
        <Hero />
        <Marquee />
        <div className="threaded" id="threaded">
          <About />
          <ClientWork />
          <OwnProjects />
          <OffTheClock />
          <Contact />
        </div>
      </main>
    </div>
  )
}
