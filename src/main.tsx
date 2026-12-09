import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Apply the persisted theme before first paint to avoid a light/dark flash.
// Must stay in sync with ThemeContext + storageService.getTheme().
try {
  const stored = localStorage.getItem('efik_hymns_theme')
  const theme = stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system'
  const dark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
  // meta theme-color is updated by ThemeContext; static default lives in index.html
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
} catch {
  document.documentElement.setAttribute('data-theme', 'light')
}

// In local dev, clear any previously installed PWA service worker so stale
// cached builds never mask live changes.
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    regs.forEach((reg) => reg.unregister().catch(() => {}))
  })
}

// Automatically recover once if a user's open tab tries to load a lazy chunk
// from a previous deployment that was replaced on the server.
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  const key = 'efik_hymns_chunk_reloaded'
  if (!sessionStorage.getItem(key)) {
    sessionStorage.setItem(key, '1')
    window.location.reload()
  }
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
