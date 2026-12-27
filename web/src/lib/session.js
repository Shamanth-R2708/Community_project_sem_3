import { idb, getMeta, setMeta } from './db.js';
import { get, set } from './state.js';
import { api, post, ApiError } from './api.js';
import { loadRecord, syncNow } from './work.js';
import { loadCatalog, syncCatalog } from './library.js';

// ---- opening a profile with no network ----
// The device keeps a slow, salted hash of the picture PIN. It keeps classmates
// out of each other's work; it is not a defence against someone who takes the
// tablet apart, and nothing secret is stored behind it. See docs/security.md.
const canHash = () => !!crypto.subtle;
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function hashPin(pin, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 250_000 }, key, 256));
}

async function open(user) {
  set({ user, stale: false });
  await setMeta('current', user);
  await Promise.all([loadRecord(), loadCatalog()]);
}

export async function signInStudent(student, pin, classCode) {
  try {
    const { user } = await post('/auth/student', { studentId: student.id, pin });
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    const old = await (await idb).get('profiles', user.id);
    await (await idb).put('profiles', {
      id: user.id, user, name: student.name, rollNo: user.rollNo, classCode, syncToken: user.syncToken, record: old?.record ?? null,
      ...(canHash() ? { salt, check: await hashPin(pin, salt) } : {}),
    });
    await setMeta('classCode', classCode);
    await open(user);
    syncCatalog(); syncNow();
  } catch (e) {
    if (e.code !== 'offline') throw e;
    await openOffline(student.id, pin);
  }
}

const misses = new Map();
async function openOffline(id, pin) {
  const p = await (await idb).get('profiles', id);
  if (!p?.check || !canHash()) throw new ApiError('offline_first_time');
  const m = misses.get(id) ?? { n: 0, until: 0 };
  if (Date.now() < m.until) throw new ApiError('locked');
  if ((await hashPin(pin, p.salt)) !== p.check) {
    misses.set(id, m.n + 1 >= 5 ? { n: 0, until: Date.now() + 5 * 60_000 } : { n: m.n + 1, until: 0 });
    throw new ApiError('wrong_pin');
  }
  misses.delete(id);
  await open(p.user);
}

/** The class list from the server, or the children who have used this device. */
export async function findClass(code) {
  const wanted = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  try {
    return { ...(await api(`/auth/class/${encodeURIComponent(wanted || '-')}`)), code: wanted };
  } catch (e) {
    if (e.code !== 'offline') throw e;
    const known = (await (await idb).getAll('profiles')).filter((p) => p.classCode === wanted && p.check);
    if (!known.length) throw new ApiError('offline_first_time');
    const { class: c, school } = known[0].user;
    return {
      code: wanted, offline: true, class: { ...c, school: school.name },
      students: known.sort((a, b) => a.rollNo - b.rollNo).map((p) => ({ id: p.id, name: p.name, rollNo: p.rollNo })),
    };
  }
}

export async function signInStaff(username, password) {
  const { user } = await post('/auth/staff', { username, password });
  await open(user);
  syncCatalog();
  return user;
}
export async function changePassword(current, next) {
  const { user } = await post('/auth/password', { current, next });
  await open(user);
}

export async function signOut() {
  await setMeta('current', null);
  set({ user: null, record: null, stale: false, pending: 0 });
  await loadCatalog();
  // With no network the cookie stays, but the x-user check stops it answering
  // for the next child, and this flag clears it once the server is back.
  await setMeta('signOutPending', true);
  await finishSignOut();
}
export async function finishSignOut() {
  if (get().user || !(await getMeta('signOutPending'))) return;
  try { await post('/auth/logout'); await setMeta('signOutPending', false); } catch { /* later */ }
}

export async function restore() {
  const user = await getMeta('current');
  if (user) set({ user });
  await Promise.all([loadRecord(), loadCatalog()]);
}

/** Ask the server whether it still agrees about who is signed in. */
export async function confirmSession() {
  const user = get().user;
  if (!user) return finishSignOut();
  try {
    const { user: now } = await api('/auth/me');
    if (get().user?.id !== user.id) return;
    if (!now) return set({ stale: true });
    const { syncToken, ...rest } = now;
    if (syncToken) {
      const p = await (await idb).get('profiles', now.id);
      if (p) await (await idb).put('profiles', { ...p, user: now, syncToken });
    }
    await setMeta('current', rest);
    set({ user: rest, stale: false });
  } catch { /* offline: carry on with what we know */ }
}
