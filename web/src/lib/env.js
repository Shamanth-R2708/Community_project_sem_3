// The guided simulation runs the real app in frames of its own, against a
// practice school that lives in the server's memory. The address says so:
// /?sim=<id>&as=teacher. Everything that could touch real data starts here.
const q = new URLSearchParams(location.search);
export const SIM = q.get('sim') ? { id: q.get('sim').replace(/[^0-9a-f]/g, ''), as: q.get('as') === 'student' ? 'student' : 'teacher', lang: q.get('lang') } : null;
export const BASE = SIM ? `/sim/${SIM.id}/api` : '/api';
export const DB_NAME = SIM ? `pustaka-sim-${SIM.id}-${SIM.as}` : 'pustaka-2';

/** localStorage and sessionStorage can be switched off; a frame must not use them. */
const box = (kind) => ({
  get(k) { try { return SIM ? null : window[kind].getItem(k); } catch { return null; } },
  set(k, v) { try { if (!SIM) v == null ? window[kind].removeItem(k) : window[kind].setItem(k, v); } catch { /* private window */ } },
});
export const local = box('localStorage');   // this browser
export const session = box('sessionStorage'); // this window only
