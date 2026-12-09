import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './lib/prefs'
import './styles/tokens.css'
import './styles/base.css'
import './styles/sections.css'
import './styles/motion.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
