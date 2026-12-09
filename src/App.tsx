import { useMagnetic } from './hooks/useMagnetic'
import { useTilt } from './hooks/useTilt'
import { usePageMotion } from './hooks/usePageMotion'
import { lazy, Suspense } from 'react'
import About from './components/About'
import ClientWork from './components/ClientWork'
import Contact from './components/Contact'
import Header from './components/Header'
import Hero from './components/Hero'
import Marquee from './components/Marquee'
import OffTheClock from './components/OffTheClock'
import OwnProjects from './components/OwnProjects'

const Thread = lazy(() => import('./components/Thread'))

export default function App() {
  usePageMotion()
  useMagnetic()
  useTilt('.project-card, .featured')
  return (
    <div className="site">
      <a className="skip-link" href="#main">Skip to content</a>
      <Suspense fallback={null}><Thread /></Suspense>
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
