import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { isNativeCapacitor } from './utils/platform';

createRoot(document.getElementById('root')!).render(<App />);

// Register offline service worker for production web builds (native Capacitor serves bundled dist/ offline)
if (
  import.meta.env.PROD &&
  !isNativeCapacitor() &&
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
