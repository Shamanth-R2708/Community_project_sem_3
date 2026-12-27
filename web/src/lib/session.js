import { idb } from './db.js';
import { get, set } from './state.js';
import { api, post, ApiError, onSignedOut } from './api.js';
import { session } from './env.js';
import { loadRecord, syncNow } from './work.js';
import { loadCatalog, syncCatalog, checkEpoch, onCleared } from './library.js';
import { connect, hangUp } from './live.js';
import { useThemeOf } from './theme.js';

// Who is signed in belongs to the window, not to the browser: a teacher and a
// student can work side by side, and a new window always begins at the login page.
export const nameKey = (s) => s.normalize('NFKC').trim().toLowerCase();

async function open(me) {
  const { user } = me;
  session.set('me', JSON.stringify(me));
  set({ me, user, notice: null, requests: 0 });
  useThemeOf(user);
  await Promise.all([loadRecord(), loadCatalog()]);
  connect();
  if (user.role === 'teacher') countRequests();
  syncCatalog(); syncNow();
}

// ---- opening the account with no network ----
// The device keeps the session locked with a key made from the password. Only
// the right password opens it, so nothing readable is left lying on a shared
// tablet. The browser offers this on https and on localhost only.
const text = new TextEncoder();
async function keyFrom(password, salt) {
  const raw = await crypto.subtle.importKey('raw', text.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 250_000 }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function remember(me, password) {
  const db = await idb;
  const old = await db.get('profiles', me.user.id);
  const row = { id: me.user.id, username: me.user.username, role: me.user.role, syncToken: me.syncToken, record: old?.record };
  if (crypto.subtle) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    row.lock = { salt, iv, box: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(password, salt), text.encode(JSON.stringify(me))) };
  }
  await db.put('profiles', row);
}
const misses = new Map();
async function openOffline(role, username, password) {
  const p = (await (await idb).getAll('profiles')).find((x) => x.username === nameKey(username) && x.role === role);
  if (!p?.lock || !crypto.subtle) throw new ApiError('offline_first_time');
  const m = misses.get(p.id) ?? { n: 0, until: 0 };
  if (Date.now() < m.until) throw new ApiError('locked', 0, { minutes: Math.ceil((m.until - Date.now()) / 60_000) });
  let me;
  try {
    me = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.lock.iv }, await keyFrom(password, p.lock.salt), p.lock.box)));
  } catch {
    misses.set(p.id, m.n >= 4 ? { n: 0, until: Date.now() + 5 * 60_000 } : { n: m.n + 1, until: 0 });
    throw m.n >= 4 ? new ApiError('locked', 0, { minutes: 5 }) : new ApiError('wrong_password', 0, { left: 4 - m.n });
  }
  misses.delete(p.id);
  // What was locked in is as old as the last login. Approval may have come since.
  await open({ ...me, user: { ...me.user, ...p.user }, syncToken: p.syncToken ?? me.syncToken });
}

export async function logIn({ role, username, password }) {
  try {
    await checkEpoch();
    const me = await post('/auth/login', { role, username, password });
    await remember(me, password);
    await open(me);
  } catch (e) {
    if (e.code !== 'offline') throw e;
    await openOffline(role, username, password);
  }
}
export async function signUp(form) {
  await checkEpoch();
  const me = await post('/auth/signup', form);
  await remember(me, form.password);
  await open(me);
}
export async function changePassword(current, next) {
  const me = await post('/auth/password', { current, next });
  await remember(me, next);
  await open(me);
}
export async function askAgain(code) {
  const me = await post('/auth/again', { code });
  adopt(me);
}

export function signOut(notice = null) {
  hangUp();
  session.set('me', null);
  set({ me: null, user: null, record: null, pending: 0, requests: 0, toast: null, notice });
}
onSignedOut(() => signOut('ended'));
onCleared(() => signOut('reset'));

function adopt(me) {
  session.set('me', JSON.stringify(me));
  set({ me, user: me.user });
}
/** Ask the server whether it still agrees about who this is. */
export async function confirmSession() {
  const before = get().user;
  if (!before) return;
  try {
    const me = await api('/auth/me');
    if (get().user?.id !== before.id) return;
    adopt(me);
    // Approval changes who this is and brings the key for handing in work. The
    // password is not at hand to lock it again, so this part lies beside the lock.
    const db = await idb;
    const p = await db.get('profiles', me.user.id);
    if (p) await db.put('profiles', { ...p, user: me.user, syncToken: me.syncToken ?? p.syncToken });
    if (before.status !== 'active' && me.user.status === 'active') { await loadCatalog(); await loadRecord(); syncCatalog(); syncNow(); }
  } catch { /* offline: carry on with what we know */ }
}
let asked = 0;
export async function countRequests() {
  const mine = ++asked;
  try { const n = (await api('/teach/people')).requests.length; if (mine === asked) set({ requests: n }); } catch { /* next time */ }
}

export async function restore() {
  let me = null;
  try { me = JSON.parse(session.get('me')); } catch { /* damaged */ }
  if (me?.token) await open(me);
}
