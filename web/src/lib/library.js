import { idb, getMeta, setMeta } from './db.js';
import { get, set } from './state.js';
import { api, ApiError } from './api.js';

const scopeOf = (user) => user?.schoolId ?? 'public';
const byId = (list, changes, gone) => {
  const m = new Map(list.map((x) => [x.id, x]));
  changes.forEach((x) => m.set(x.id, x));
  gone.forEach((id) => m.delete(id));
  return [...m.values()];
};

export async function loadCatalog() {
  const catalog = (await getMeta(`catalog:${scopeOf(get().user)}`)) ?? (await getMeta('catalog:public')) ?? null;
  set({ catalog });
  await refreshSaved();
}

// One at a time, and never skipped: the viewer may have changed since the last began.
let line = Promise.resolve();
export const syncCatalog = () => (line = line.then(run, run));
async function run() {
  const { user, stale } = get();
  if (stale) return; // the server would answer as if we were a visitor
  const scope = scopeOf(user);
  const have = await getMeta(`catalog:${scope}`);
  let d;
  try { d = await api(`/catalog?since=${have?.cursor ?? 0}&scope=${encodeURIComponent(have?.scope ?? '')}`); } catch { return; }
  if (d.scope !== scope) return; // signed in or out while this was on its way
  const base = d.full || !have ? { chapters: [], resources: [], quizzes: [] } : have;
  const next = {
    scope, cursor: d.cursor, subjects: d.subjects, at: new Date().toISOString(),
    chapters: byId(base.chapters, d.chapters, []),
    resources: byId(base.resources, d.resources, d.removed.resources),
    quizzes: byId(base.quizzes, d.quizzes, d.removed.quizzes),
  };
  await setMeta(`catalog:${scope}`, next);
  if (scopeOf(get().user) === scope) set({ catalog: next });
  for (const id of [...d.removed.resources, ...d.removed.quizzes]) await forget(id);
  await refreshSaved();
  // Bring saved copies up to date quietly.
  for (const item of [...next.resources, ...next.quizzes]) {
    const s = get().saved[item.id];
    if (s && s.version < item.version) await keep(item).catch(() => {});
  }
  // After an app update the PDF reader is a new file, so fetch that too.
  if (!readerKept && next.resources.some((x) => x.kind === 'pdf' && get().saved[x.id])) {
    readerKept = await keepReader().then(() => true, () => false);
  }
}
let readerKept = false;
const keepReader = () => import('../ui/pdf-view.jsx').then((m) => m.warm());

export async function refreshSaved() {
  const saved = {};
  for (const x of await (await idb).getAll('items')) saved[x.id] = { version: x.version, bytes: x.size ?? 0 };
  set({ saved });
}

const isQuiz = (item) => !item.kind;
const pathOf = (item) => (isQuiz(item) ? `/quizzes/${item.id}` : `/resources/${item.id}`);

/** Puts one item on this device, file included. */
export async function keep(item) {
  const full = await api(pathOf(item));
  const db = await idb;
  if (full.fileId) {
    const res = await api(`/files/${full.fileId}`, { raw: true, timeout: 0 });
    const blob = await res.blob().catch(() => { throw new ApiError('offline', 0); });
    const old = await db.get('items', full.id);
    await db.put('blobs', blob, full.fileId);
    if (old?.fileId && old.fileId !== full.fileId) await db.delete('blobs', old.fileId);
    if (full.kind === 'pdf') await keepReader();
  }
  await db.put('items', full);
  set({ saved: { ...get().saved, [full.id]: { version: full.version, bytes: full.size ?? 0 } } });
  return full;
}
async function forget(id) {
  const db = await idb;
  const x = await db.get('items', id);
  if (!x) return;
  if (x.fileId) await db.delete('blobs', x.fileId);
  await db.delete('items', id);
}

export async function saveAll(items, onStep = () => {}) {
  navigator.storage?.persist?.(); // ask the browser not to clear us when space is short
  let done = 0;
  for (const item of items) {
    const s = get().saved[item.id];
    if (!s || s.version < item.version) await keep(item);
    onStep(++done, items.length);
  }
}
export async function removeAll(ids) {
  for (const id of ids) await forget(id);
  await refreshSaved();
}

/** The full book, note or quiz: newest if we can, the saved copy if we cannot. */
export async function openItem(id) {
  const { catalog } = get();
  const listed = catalog?.resources.find((x) => x.id === id) ?? catalog?.quizzes.find((x) => x.id === id);
  const local = await (await idb).get('items', id);
  if (local && (!listed || local.version >= listed.version)) return local;
  if (!listed) throw new ApiError('not_found', 404);
  try {
    // Text is tiny, so anything opened once is kept.
    return listed.fileId ? await api(pathOf(listed)) : await keep(listed);
  } catch (e) {
    if (local) return local;
    throw e.code === 'offline' ? new ApiError('not_saved') : e;
  }
}
/** An address for a PDF or video: our own copy when there is one. */
export async function fileUrl(item) {
  const blob = await (await idb).get('blobs', item.fileId);
  return blob ? URL.createObjectURL(blob) : `/api/files/${item.fileId}`;
}

export const itemsOf = (catalog, chapterId) => ({
  resources: catalog.resources.filter((r) => r.chapterId === chapterId).sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind)),
  quizzes: catalog.quizzes.filter((q) => q.chapterId === chapterId),
});
const ORDER = ['book', 'video', 'audio', 'note', 'pdf'];
/** Chapters that have something in them. */
export function shelf(catalog, grade) {
  if (!catalog) return [];
  const full = new Set([...catalog.resources, ...catalog.quizzes].map((x) => x.chapterId));
  const order = catalog.subjects.map((s) => s.id);
  return catalog.chapters.filter((c) => full.has(c.id) && (!grade || c.grade === grade))
    .sort((a, b) => a.grade - b.grade || order.indexOf(a.subject) - order.indexOf(b.subject) || a.number - b.number);
}
export function search(catalog, q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const text = (o) => Object.values(o ?? {}).join(' ');
  return shelf(catalog).filter((c) => {
    const { resources, quizzes } = itemsOf(catalog, c.id);
    const subject = catalog.subjects.find((s) => s.id === c.subject);
    const hay = [c.title, c.summary, subject?.name, ...resources.map((r) => r.title), ...quizzes.map((r) => r.title)].map(text).join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
