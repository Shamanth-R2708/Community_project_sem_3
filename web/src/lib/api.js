import { get, set } from './state.js';
import { BASE } from './env.js';

export class ApiError extends Error {
  constructor(code, status, detail) { super(code); Object.assign(this, { code, status, detail }); }
}
/** The simulation switches this on to show the app with the network off. */
export const net = { cut: false };
let signedOut = () => {};
export const onSignedOut = (f) => { signedOut = f; };

/** Talks to the server, and notices when the server cannot be reached. */
export async function api(path, { method = 'GET', body, headers = {}, timeout = 15000, raw = false, token = get().me?.token } = {}) {
  const form = body instanceof FormData;
  let res;
  try {
    if (net.cut) throw new TypeError('cut');
    res = await fetch(`${BASE}${path}`, {
      method, credentials: 'omit',
      signal: timeout ? AbortSignal.timeout(timeout) : undefined,
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body && !form ? { 'content-type': 'application/json' } : {}), ...headers },
      body: form ? body : body && JSON.stringify(body),
    });
    // A proxy answers for a server that is down.
    if ([502, 503, 504].includes(res.status)) throw new TypeError('gateway');
  } catch {
    if (get().online) set({ online: false });
    throw new ApiError('offline', 0);
  }
  if (!get().online) set({ online: true });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    if (res.status === 401 && detail.error === 'sign_in' && token && token === get().me?.token) signedOut();
    throw new ApiError(detail.error ?? 'server', res.status, detail);
  }
  return raw ? res : res.json();
}
export const post = (path, body = {}, opts) => api(path, { method: 'POST', body, ...opts });
export const put = (path, body, opts) => api(path, { method: 'PUT', body, ...opts });
export const del = (path) => api(path, { method: 'DELETE' });

/** Sends a file and tells how far it has got, which fetch cannot do. */
export function send(method, path, form, onPart = () => {}) {
  return new Promise((ok, no) => {
    if (net.cut) { set({ online: false }); no(new ApiError('offline', 0)); return; }
    const x = new XMLHttpRequest();
    x.open(method, `${BASE}${path}`);
    x.setRequestHeader('authorization', `Bearer ${get().me?.token}`);
    x.upload.onprogress = (e) => e.lengthComputable && onPart(e.loaded / e.total);
    x.onerror = () => { set({ online: false }); no(new ApiError('offline', 0)); };
    x.onload = () => {
      let d = {};
      try { d = JSON.parse(x.responseText); } catch { /* a proxy's own page */ }
      if (x.status < 300) ok(d); else no(new ApiError(d.error ?? 'server', x.status, d));
    };
    x.send(form);
  });
}

/** randomUUID exists only on https and localhost; a school server may be plain http. */
export function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + x.toString(16).padStart(2, '0')).join('');
}
