import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import './controller.css'
import ControllerPage from './ControllerPage'

// The page always starts at the hero, under the intro.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ControllerPage />
  </StrictMode>,
)
