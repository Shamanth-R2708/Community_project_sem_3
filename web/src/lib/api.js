import { get, set } from './state.js';

export class ApiError extends Error {
  constructor(code, status, detail) { super(code); Object.assign(this, { code, status, detail }); }
}

/** Talks to the server, and notices when the server cannot be reached. */
export async function api(path, { method = 'GET', body, headers = {}, timeout = 15000, raw = false } = {}) {
  const form = body instanceof FormData;
  const user = get().user;
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method, credentials: 'same-origin',
      signal: timeout ? AbortSignal.timeout(timeout) : undefined,
      headers: {
        ...(method === 'GET' ? {} : { 'x-pustaka': '1' }), ...(user ? { 'x-user': user.id } : {}),
        ...(body && !form ? { 'content-type': 'application/json' } : {}), ...headers,
      },
      body: form ? body : body && JSON.stringify(body),
    });
    // A proxy answers for a server that is down.
    if (res.status === 502 || res.status === 503 || res.status === 504) throw new TypeError('gateway');
  } catch {
    if (get().online) set({ online: false });
    throw new ApiError('offline', 0);
  }
  if (!get().online) set({ online: true });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    if (res.status === 401 && detail.error === 'sign_in' && get().user) set({ stale: true });
    throw new ApiError(detail.error ?? 'server', res.status, detail);
  }
  return raw ? res : res.json();
}
export const post = (path, body = {}, opts) => api(path, { method: 'POST', body, ...opts });

/** randomUUID exists only on https and localhost; a school server may be plain http. */
export function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + x.toString(16).padStart(2, '0')).join('');
}
