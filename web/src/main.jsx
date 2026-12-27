import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './styles.css';
import './lib/i18n.js';
import { App } from './app.jsx';
import { SIM } from './lib/env.js';
import { get, set } from './lib/state.js';
import { restore } from './lib/session.js';
import { checkEpoch } from './lib/library.js';
import { connect, refresh } from './lib/live.js';

createRoot(document.getElementById('root')).render(<App />);

restore().catch(console.error).finally(() => { set({ ready: true }); if (!SIM) checkEpoch().catch(() => {}); });

// navigator.onLine only knows about the cable, not about the school server, so
// while we believe we are offline we also knock on the door now and then.
const knock = () => checkEpoch().then(() => { if (get().user) { connect(); refresh(); } }, () => {});
addEventListener('online', knock);
addEventListener('offline', () => set({ online: false }));
document.addEventListener('visibilitychange', () => { if (!document.hidden && get().ready) refresh(); });
setInterval(() => { if (!get().online && !document.hidden) knock(); }, 8_000);

if (SIM) import('./sim/frame.js');
else if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const update = registerSW({ onNeedRefresh: () => set({ update: () => update(true) }) });
}
