import { idb, getMeta, setMeta, belongTo } from './db.js';
import { get, set, toast } from './state.js';
import { api, ApiError } from './api.js';
import { BASE } from './env.js';
import { say, inLang } from './i18n.js';
import { SUBJECTS, subjectsFor } from '../../../shared/subjects.js';

const byId = (list, changes, gone) => {
  const m = new Map(list.map((x) => [x.id, x]));
  changes.forEach((x) => m.set(x.id, x));
  gone.forEach((id) => m.delete(id));
  return [...m.values()];
};

export async function loadCatalog() {
  set({ catalog: (await getMeta('catalog')) ?? null });
  await refreshSaved();
}

let cleared = () => {};
/** What to do when the school turns out to have been reset. */
export const onCleared = (f) => { cleared = f; };
export async function checkEpoch() {
  const { epoch, invite } = await api('/health', { timeout: 6000 });
  if (Boolean(invite) !== get().invite) set({ invite: Boolean(invite) });
  if (await belongTo(epoch)) { cleared(); return true; }
  return false;
}

// One at a time, and never skipped: more may have changed since the last began.
let line = Promise.resolve();
export const syncCatalog = () => (line = line.then(run, run));
async function run() {
  const { user } = get();
  if (user?.status !== 'active') return;
  const have = await getMeta('catalog');
  let d;
  try { d = await api(`/catalog?since=${have?.cursor ?? 0}&epoch=${encodeURIComponent(have?.epoch ?? '')}`); } catch { return; }
  if (get().user?.id !== user.id) return;
  if (await belongTo(d.epoch)) { cleared(); return; }
  const base = d.full || !have ? { books: [], quizzes: [], media: [] } : have;
  const next = { epoch: d.epoch, cursor: d.cursor };
  for (const k of ['books', 'quizzes', 'media']) next[k] = byId(base[k], d[k], d.removed[k] ?? []);
  await setMeta('catalog', next);
  set({ catalog: next });
  if (have && !d.full) announce(have, next, user);
  if (have) {
    const live = new Set([...next.books, ...next.quizzes, ...next.media].map((x) => x.id));
    for (const x of await (await idb).getAll('items')) if (!live.has(x.id)) await forget(x.id);
  }
  await refreshSaved();
  // Bring saved copies up to date quietly.
  for (const item of [...next.books, ...next.quizzes, ...next.media]) {
    const s = get().saved[item.id];
    if (s && s.version < item.version) await keep(item).catch(() => {});
  }
  // After an app update the PDF reader is a new file, so fetch that too.
  if (!readerKept && next.books.some((x) => x.kind === 'pdf' && get().saved[x.id])) readerKept = await keepReader().then(() => true, () => false);
}
/** Names what somebody else has just added, with a way to open it. */
function announce(before, after, user) {
  for (const [kind, path] of [['books', (x) => `/book/${x.id}`], ['quizzes', (x) => `/quiz/${x.id}`], ['media', (x) => `/media/${x.id}`]]) {
    const known = new Set(before[kind].map((x) => x.id));
    const fresh = after[kind].filter((x) => !known.has(x.id) && x.authorId !== user.id).at(-1);
    if (!fresh) continue;
    const book = kind === 'books' ? fresh : after.books.find((b) => b.id === fresh.bookId);
    if (book) toast(say(`live.${kind}`, { title: inLang(fresh.title), grade: book.grade, subject: inLang(SUBJECTS[book.subject]) }), { href: path(fresh) });
  }
}
let readerKept = false;
const keepReader = () => import('../ui/pdf-view.jsx').then((m) => m.warm());

export async function refreshSaved() {
  const saved = {};
  for (const x of await (await idb).getAll('items')) if (x.kept) saved[x.id] = { version: x.version, bytes: x.size ?? 0 };
  set({ saved });
}

const pathOf = (item) => (item.questions != null ? `/quizzes/${item.id}` : item.grade ? `/books/${item.id}` : `/media/${item.id}`);

/** Puts one item on this device, file included. */
async function keep(item, onBytes) {
  const full = await api(pathOf(item));
  const db = await idb;
  if (full.fileId) {
    const blob = await download(full, onBytes);
    const old = await db.get('items', full.id);
    await db.put('blobs', blob, full.fileId);
    if (old?.fileId && old.fileId !== full.fileId) await db.delete('blobs', old.fileId);
    if (full.kind === 'pdf') await keepReader();
  }
  await db.put('items', { ...full, kept: true });
  set({ saved: { ...get().saved, [full.id]: { version: full.version, bytes: full.size ?? 0 } } });
}
// A video on a village connection will be cut off part way. We carry on from
// the byte where it stopped, now or, if the line stays dead, the next time
// somebody presses Save. A file never changes under its id, so the parts fit.
async function download({ fileId, size }, onBytes = () => {}) {
  const db = await idb;
  const part = `part:${fileId}`;
  let have = (await db.get('blobs', part)) ?? new Blob([]);
  for (let misses = 0; have.size < size;) {
    const chunks = [];
    let got = have.size, type = have.type, problem = null;
    try {
      const res = await api(`/files/${fileId}`, { raw: true, timeout: 0, headers: have.size ? { range: `bytes=${have.size}-` } : {} });
      if (res.status !== 206) { have = new Blob([]); got = 0; }
      type = res.headers.get('content-type') ?? type;
      const reader = res.body.getReader();
      for (;;) {
        const { done, value } = await patient(reader.read());
        if (done) break;
        chunks.push(value); got += value.length; onBytes(got);
      }
    } catch (e) { problem = e; }
    if (chunks.length) have = new Blob([have, ...chunks], { type });
    if (have.size >= size) break;
    if (chunks.length) misses = 0;
    if (problem?.status >= 400 || ++misses > 4) { await db.put('blobs', have, part); throw problem?.status >= 400 ? problem : new ApiError('offline', 0); }
    await new Promise((r) => setTimeout(r, 1000 * misses));
  }
  await db.delete('blobs', part);
  return have;
}
/** A dead line often says nothing at all, so silence counts as a break too. */
const patient = (read) => Promise.race([read, new Promise((_, no) => setTimeout(() => no(new Error('silence')), 20_000))]);

async function forget(id) {
  const db = await idb;
  const x = await db.get('items', id);
  if (!x) return;
  if (x.fileId) { await db.delete('blobs', x.fileId); await db.delete('blobs', `part:${x.fileId}`); }
  await db.delete('items', id);
}
export async function saveAll(items, onStep = () => {}) {
  navigator.storage?.persist?.(); // ask the browser not to clear us when space is short
  const wanted = items.filter((x) => !(get().saved[x.id]?.version >= x.version));
  const total = wanted.reduce((n, x) => n + x.size, 0);
  let done = 0;
  onStep(0, total);
  for (const item of wanted) {
    await keep(item, (n) => onStep(done + n, total));
    done += item.size;
    onStep(done, total);
  }
}
export async function removeAll(ids) {
  for (const id of ids) await forget(id);
  await refreshSaved();
}

const listedAs = (catalog, id) => catalog && [...catalog.books, ...catalog.quizzes, ...catalog.media].find((x) => x.id === id);
/** The full lesson, quiz or film: newest if we can, the copy here if we cannot. */
export async function openItem(id) {
  const { catalog } = get();
  const listed = listedAs(catalog, id);
  const here = await (await idb).get('items', id);
  if (here && (!listed || here.version >= listed.version)) return { ...here, here: !!here.kept };
  if (!listed) throw new ApiError('not_found', 404);
  try {
    const full = await api(pathOf(listed));
    // Text is tiny, so anything opened once can be opened again with no network.
    if (!full.fileId) await (await idb).put('items', { ...full, kept: !!here?.kept });
    return full;
  } catch (e) {
    if (here) return { ...here, here: true };
    throw e.code === 'offline' ? new ApiError('not_saved') : e;
  }
}
/** An address for a file: our own copy when there is one. */
export async function fileUrl(item) {
  const blob = await (await idb).get('blobs', item.fileId);
  return blob ? URL.createObjectURL(blob) : linkTo(item);
}
export const linkTo = (item) => `${BASE}/files/${item.fileId}?k=${get().me?.fileKey ?? ''}`;

const old = (a, b) => (b.builtin - a.builtin) || new Date(a.updatedAt) - new Date(b.updatedAt);
export const partsOf = (catalog, bookId) => ({
  quizzes: (catalog?.quizzes ?? []).filter((q) => q.bookId === bookId).sort(old),
  media: (catalog?.media ?? []).filter((m) => m.bookId === bookId).sort(old),
});
export const booksOn = (catalog, grade, subject) => (catalog?.books ?? []).filter((b) => b.grade === grade && b.subject === subject).sort(old);
export const allOf = (catalog, book) => { const p = partsOf(catalog, book.id); return [book, ...p.quizzes, ...p.media]; };
/** 'none', 'some' (something new was added since) or 'all' */
export function keptState(saved, items) {
  if (!saved[items[0].id]) return 'none';
  return items.every((x) => saved[x.id]) ? 'all' : 'some';
}
export function find(catalog, { q = '', grade, subject, author }) {
  const words = q.normalize('NFC').toLowerCase().split(/\s+/).filter(Boolean);
  const text = (o) => (typeof o === 'string' ? o : Object.values(o ?? {}).join(' '));
  return (catalog?.books ?? []).filter((b) => (!grade || b.grade === grade) && (!subject || b.subject === subject) && (!author || b.authorId === author)
    && words.every((w) => [b.title, b.summary, SUBJECTS[b.subject], b.author].map(text).join(' ').toLowerCase().includes(w)))
    .sort((a, b) => a.grade - b.grade || subjectsFor(a.grade).indexOf(a.subject) - subjectsFor(b.grade).indexOf(b.subject) || old(a, b));
}
