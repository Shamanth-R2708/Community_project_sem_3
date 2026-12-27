import { useSyncExternalStore } from 'react';
import { local } from './env.js';
import { get } from './state.js';
import { post } from './api.js';

// The colours are CSS variables under <html data-theme>, so a change is one
// attribute: nothing re-renders. public/theme.js sets it before the first paint.
const root = document.documentElement;
const listeners = new Set();
const now = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');

function apply(theme) {
  root.dataset.theme = theme;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#0f1530' : '#f3f6fb');
  listeners.forEach((l) => l());
}
/** On signing in: this person's own choice, or whatever the screen shows now. */
export function useThemeOf(user) {
  const theme = user.theme ?? local.get(`theme:${user.id}`);
  if (theme && theme !== now()) apply(theme);
  if (theme) local.set('theme', theme);
}
export function toggleTheme(from) {
  const next = now() === 'dark' ? 'light' : 'dark';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (document.startViewTransition && !calm && from) {
    // The new colours spread from the button that was pressed.
    const b = from.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    root.style.setProperty('--tx', `${x}px`); root.style.setProperty('--ty', `${y}px`);
    root.style.setProperty('--tr', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    const turn = document.startViewTransition(() => apply(next));
    for (const p of [turn.ready, turn.finished]) p.catch(() => {}); // a second press cuts the first short
  } else apply(next);
  local.set('theme', next);
  const { user } = get();
  if (user) {
    user.theme = next;
    local.set(`theme:${user.id}`, next);
    post('/auth/theme', { theme: next }).catch(() => {}); // kept here; the server hears next time
  }
}
export const useTheme = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, now);
