import { idb } from './db.js';
import { get, set } from './state.js';
import { api, uuid } from './api.js';
import { grade } from '../../../shared/grading.js';
import { earnedStamps } from '../../../shared/stamps.js';

const EMPTY = { attempts: [], reading: [], stamps: [] };
const isStudent = (u) => u?.role === 'student' && u.status === 'active';

/** What the server last told us, plus what it has not heard yet. */
export async function loadRecord() {
  const { user } = get();
  if (!isStudent(user)) return set({ record: null, pending: 0 });
  const db = await idb;
  const base = (await db.get('profiles', user.id))?.record ?? EMPTY;
  const waiting = await db.getAllFromIndex('outbox', 'user', user.id);
  const known = new Set(base.attempts.map((a) => a.id));
  const attempts = [...waiting.filter((x) => x.kind === 'attempt' && !known.has(x.id)).map((x) => x.shown), ...base.attempts]
    .sort((a, b) => new Date(b.at) - new Date(a.at));
  const reading = new Map(base.reading.map((r) => [r.bookId, r]));
  for (const x of waiting.filter((w) => w.kind === 'reading')) {
    const old = reading.get(x.item.bookId);
    reading.set(x.item.bookId, { ...x.item, done: x.item.done || !!old?.done });
  }
  const record = { attempts, reading: [...reading.values()] };
  if (get().user?.id !== user.id) return;
  set({ record: { ...record, stamps: earnedStamps(record) }, pending: waiting.length });
}

async function queue(row) {
  await (await idb).put('outbox', row);
  await loadRecord();
  // A score goes at once: the next thing a child does may be to close the tablet.
  if (row.kind === 'attempt') syncNow(); else syncSoon();
}

/** Marks a finished quiz here and now, and puts the answers in the post. */
export async function finishQuiz(quiz, answers, subject) {
  const { correct, total, results } = grade(quiz.questions, answers);
  const { user, record } = get();
  if (!isStudent(user)) return { correct, total, results, stamps: [] };
  const id = uuid();
  const at = new Date().toISOString();
  const before = record?.stamps ?? [];
  await queue({
    id, userId: user.id, kind: 'attempt',
    item: { kind: 'attempt', id, quizId: quiz.id, version: quiz.version, answers, at },
    shown: { id, quizId: quiz.id, bookId: quiz.bookId, subject, correct, total, at },
  });
  return { correct, total, results, stamps: get().record.stamps.filter((s) => !before.includes(s)) };
}

export async function notePage(bookId, page, pages, done) {
  const { user, record } = get();
  if (!isStudent(user)) return;
  const old = record?.reading.find((r) => r.bookId === bookId);
  if (old && old.page === page && (old.done || !done)) return;
  const id = `read:${user.id}:${bookId}`; // one row per book: only the latest page matters
  await queue({
    id, userId: user.id, kind: 'reading', stamp: uuid(),
    item: { kind: 'reading', id: id.slice(0, 80), bookId, page, pages, done: done || !!old?.done, at: new Date().toISOString() },
  });
}

let timer;
const syncSoon = () => { clearTimeout(timer); timer = setTimeout(syncNow, 1200); };

let line = Promise.resolve();
export const syncNow = () => (line = line.then(run, run));
async function run() {
  const db = await idb;
  const me = get().user?.id;
  const waiting = await db.getAll('outbox');
  for (const p of await db.getAll('profiles')) {
    if (!p.syncToken) continue; // a teacher, or not approved yet
    const rows = waiting.filter((x) => x.userId === p.id);
    if (!rows.length && p.id !== me) continue;
    try {
      let record;
      for (let i = 0; i === 0 || i < rows.length; i += 50) record = await send(db, p, rows.slice(i, i + 50));
      const now = await db.get('profiles', p.id);
      if (now && record) await db.put('profiles', { ...now, record });
    } catch (e) {
      if (e.code === 'offline' || e.status >= 500 || e.status === 429) break;
      // 401: the password was changed. The work waits here for the next sign-in.
    }
  }
  await loadRecord();
}
async function send(db, profile, rows) {
  const call = (list) => api('/sync', { method: 'POST', body: { items: list.map((r) => r.item) }, token: profile.syncToken, timeout: 40000 });
  let out;
  try {
    out = await call(rows);
  } catch (e) {
    if (e.status !== 400) throw e;
    if (rows.length === 1) { await db.delete('outbox', rows[0].id); return null; } // damaged; it can never be filed
    let last = null;
    for (const r of rows) last = (await send(db, profile, [r])) ?? last;
    return last;
  }
  for (const r of rows) {
    const now = await db.get('outbox', r.id);
    if (now && now.stamp === r.stamp) await db.delete('outbox', r.id); // unless a newer page was noted meanwhile
  }
  return out.record;
}
