import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { watchTouch } from './a11y/touch.ts'

// Whether a finger or a mouse is on the screen, kept on <html> for the stylesheets.
watchTouch()

const root = createRoot(document.getElementById('root')!)

root.render(
  <StrictMode>
    <App />
  </StrictMode>,
)
