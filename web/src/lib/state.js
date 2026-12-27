import { useSyncExternalStore, useRef } from 'react';

let state = {
  ready: false,
  online: navigator.onLine,
  /** { token, user, fileKey, syncToken } for this window */
  me: null,
  user: null,
  /** Opened with no network; the server has not agreed to it yet. */
  catalog: null,
  /** id -> { version, bytes } for what somebody chose to keep on this device */
  saved: {},
  /** the child's work: attempts, reading, stamps */
  record: null,
  pending: 0,
  /** requests waiting for a teacher */
  requests: 0,
  /** goes up when students, requests or results change */
  people: 0,
  toast: null,
  /** shown on the login page, for instance after a full reset */
  notice: null,
  /** this library asks new teachers for an invite code */
  invite: false,
  update: null,
};
const listeners = new Set();
export const get = () => state;
export function set(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };

const same = (a, b) => Object.is(a, b) || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => Object.is(x, b[i])));
export function useApp(select) {
  const last = useRef();
  return useSyncExternalStore(subscribe, () => {
    const next = select(state);
    if (!same(last.current, next)) last.current = next;
    return last.current;
  });
}

let timer;
export function toast(message, { kind = 'ok', href } = {}) {
  clearTimeout(timer);
  set({ toast: { message, kind, href, n: Date.now() } });
  timer = setTimeout(() => set({ toast: null }), 6000);
}
