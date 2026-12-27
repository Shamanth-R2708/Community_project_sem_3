import { get, set } from './state.js';
import { BASE } from './env.js';
import { net } from './api.js';
import { syncCatalog, checkEpoch } from './library.js';
import { syncNow } from './work.js';
import { confirmSession, countRequests } from './session.js';

// The open line to the server. It only says that something changed; what
// changed is then fetched in the usual way.
let ws = null, again = null, tries = 0;

const heard = {
  catalog: syncCatalog,
  me: confirmSession,
  people() { set({ people: get().people + 1 }); if (get().user?.role === 'teacher') countRequests(); },
  reset: () => checkEpoch().catch(() => {}),
};

export function connect() {
  hangUp();
  if (!get().me || net.cut) return;
  const line = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${BASE}/live`);
  line.onopen = () => line.send(JSON.stringify({ token: get().me?.token }));
  line.onmessage = (m) => {
    const { type } = JSON.parse(m.data);
    if (type === 'hello') { tries = 0; set({ online: true }); refresh(); /* what happened before the line was open */ } else heard[type]?.();
  };
  line.onclose = (e) => {
    if (line !== ws) return;
    ws = null;
    if (e.code === 4001) { confirmSession(); return; }
    tries++;
    clearTimeout(again);
    again = setTimeout(connect, Math.min(1000 * 2 ** Math.min(tries, 5), 20_000) * (0.7 + Math.random() * 0.6));
  };
}
export function hangUp() { clearTimeout(again); const old = ws; ws = null; old?.close(); }

/** Catch up on everything, for instance after the laptop was shut. */
export async function refresh() {
  if (!get().user) return;
  await confirmSession();
  heard.people();
  await Promise.all([syncCatalog(), syncNow()]);
}
// Some school networks block web sockets. Then this still brings changes in.
setInterval(() => { if (get().user && !document.hidden && !net.cut && ws?.readyState !== WebSocket.OPEN) refresh(); }, 15_000);
