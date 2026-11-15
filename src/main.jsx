import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Service worker потрібен лише для критеріїв "installable PWA" (Chrome/Android дивиться на
// нього поруч із manifest, інакше install-prompt не з'явиться) — у самому Electron-застосунку
// (той самий бандл, інший host) реєстрація просто зайва, тож пропускаємо. navigator.serviceWorker
// відсутній у дуже старих браузерах — перевіряємо перед викликом, а не покладаємось "має бути".
if ('serviceWorker' in navigator && !window.windowControls) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
