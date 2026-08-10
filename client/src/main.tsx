import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import './i18n'

// Register SW and set up app update detection
if ('serviceWorker' in navigator) {
  // Listen for update events from the inline script in index.html
  window.addEventListener('sw-update', ((e: CustomEvent) => {
    const { registration } = e.detail;
    const shouldUpdate = window.confirm(
      'A new version of FlowChat is available. Update to get the latest features and fixes?'
    );
    if (shouldUpdate && registration.waiting) {
      registration.waiting.postMessage({ type: 'skip-waiting' });
      window.location.reload();
    }
  }) as EventListener);

  // Reload when a new SW takes control
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
