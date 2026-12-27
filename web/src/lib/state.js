import { useSyncExternalStore, useRef } from 'react';

let state = {
  ready: false,
  online: navigator.onLine,
  user: null,
  /** Signed in on this device, but the server wants the PIN again. */
  stale: false,
  catalog: null,
  /** id -> { version, bytes } for everything kept on this device */
  saved: {},
  /** the child's work: attempts, reading, stamps, assignments */
  record: null,
  pending: 0,
  toast: null,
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
export function toast(message, kind = 'ok') {
  clearTimeout(timer);
  set({ toast: { message, kind } });
  timer = setTimeout(() => set({ toast: null }), 5000);
}
