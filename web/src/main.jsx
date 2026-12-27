import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './styles.css';
import './lib/i18n.js';
import { App } from './app.jsx';
import { get, set } from './lib/state.js';
import { api } from './lib/api.js';
import { restore, confirmSession } from './lib/session.js';
import { syncCatalog } from './lib/library.js';
import { syncNow } from './lib/work.js';

createRoot(document.getElementById('root')).render(<App />);

async function refresh() {
  await confirmSession();
  await Promise.all([syncCatalog(), syncNow()]);
}
restore().catch(console.error).finally(() => { set({ ready: true }); refresh(); });

// navigator.onLine only knows about the cable, not about the school server, so
// while we believe we are offline we also knock on the door now and then.
const knock = () => api('/health', { timeout: 5000 }).then(refresh, () => {});
addEventListener('online', knock);
addEventListener('offline', () => set({ online: false }));
document.addEventListener('visibilitychange', () => { if (!document.hidden && get().ready) refresh(); });
setInterval(() => { if (!get().online && !document.hidden) knock(); }, 20_000);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const update = registerSW({ onNeedRefresh: () => set({ update: () => update(true) }) });
}
