import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './i18n'
import App from './App'
import { applyTextSize, loadSettings } from './lib/settings'

// Set the chosen screen size before the first paint, so nothing jumps.
applyTextSize(loadSettings().textSize)

// Ask the browser not to clear our data when storage is low.
navigator.storage?.persist?.()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
