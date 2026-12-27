import { Router } from 'express';
import { fail, parse } from '../http.js';
import { need } from '../auth.js';
import { syncItems } from '../schemas.js';
import { grade } from '../../shared/grading.js';
import { earnedStamps } from '../../shared/stamps.js';

const common = (x) => ({ id: x.id, title: x.title, size: x.size, version: x.version, author: x.author_name, authorId: x.author_id, builtin: !!x.origin, updatedAt: x.updated_at });
export const bookOut = (x) => ({ ...common(x), grade: x.grade, subject: x.subject, summary: x.summary, cover: x.cover || null, kind: x.kind, fileId: x.file_id });
export const quizOut = (x) => ({ ...common(x), bookId: x.book_id, questions: x.questions });
export const mediaOut = (x) => ({ ...common(x), bookId: x.book_id, kind: x.kind, fileId: x.file_id });

export function libraryRoutes({ db, auth, storage, live }) {
  const r = Router();

  // The catalogue is small and lives on the device. After the first visit only
  // what changed since the device last asked travels over the network.
  r.get('/catalog', need(), async (req, res) => {
    const { epoch } = await db.one('SELECT epoch FROM school');
    const asked = req.query.epoch === epoch ? Math.max(0, Number(req.query.since) || 0) : 0;
    // Two teachers may save at the same moment and finish out of order, so a few
    // changes from just before are sent again. Repeating one does no harm.
    const since = asked && Math.max(1, asked - 10);
    const { cursor } = await db.one(
      `SELECT GREATEST((SELECT COALESCE(max(rev),0) FROM books), (SELECT COALESCE(max(rev),0) FROM quizzes), (SELECT COALESCE(max(rev),0) FROM media)) AS cursor`);
    const out = { epoch, cursor: Number(cursor), full: !since, removed: {} };
    for (const [table, shape] of [['books', bookOut], ['quizzes', quizOut], ['media', mediaOut]]) {
      const rows = await db.query(`SELECT * FROM ${table} WHERE rev > $1 ORDER BY rev`, [since]);
      out[table] = rows.filter((x) => !x.removed).map(shape);
      out.removed[table] = since ? rows.filter((x) => x.removed).map((x) => x.id) : [];
    }
    res.json(out);
  });

  const live1 = async (table, id) => (await db.one(`SELECT * FROM ${table} WHERE id = $1 AND NOT removed`, [id])) ?? fail(404, 'not_found');
  r.get('/books/:id', need(), async (req, res) => { const b = await live1('books', req.params.id); res.json({ ...bookOut(b), body: b.body }); });
  r.get('/media/:id', need(), async (req, res) => { const m = await live1('media', req.params.id); res.json({ ...mediaOut(m), body: m.body }); });
  // The answers travel with the paper, so that it can be marked with no
  // network. These are practice papers; docs/security.md explains the trade.
  r.get('/quizzes/:id', need(), async (req, res) => {
    const q = await live1('quizzes', req.params.id);
    const v = await db.one('SELECT questions FROM quiz_versions WHERE quiz_id = $1 AND version = $2', [q.id, q.version]);
    res.json({ ...quizOut(q), questions: v.questions });
  });

  // <img> and <video> cannot send a header, so they carry a key in the address
  // that opens files and nothing else.
  r.get('/files/:id', async (req, res) => {
    const user = req.user ?? await auth.userFrom(String(req.query.k ?? ''), 'file');
    if (user?.status !== 'active') fail(401, 'sign_in');
    const file = await db.one('SELECT * FROM files WHERE id = $1', [req.params.id]);
    if (!file) fail(404, 'not_found');
    res.set({
      'Content-Type': file.mime, 'Cache-Control': 'private, max-age=31536000, immutable', 'Accept-Ranges': 'bytes',
      'Content-Disposition': 'inline', 'Content-Security-Policy': "default-src 'none'; sandbox",
    });
    const m = /^bytes=(\d+)-(\d*)$/.exec(req.get('range') ?? '');
    let range;
    if (m) {
      const start = Number(m[1]);
      const end = Math.min(m[2] ? Number(m[2]) : file.size - 1, file.size - 1);
      if (start > end) { res.set('Content-Range', `bytes */${file.size}`); return res.status(416).end(); }
      range = { start, end };
      res.status(206).set('Content-Range', `bytes ${start}-${end}/${file.size}`);
    }
    res.set('Content-Length', String(range ? range.end - range.start + 1 : file.size));
    const stream = await storage.stream(file.id, range);
    stream.on('error', () => res.destroy());
    res.on('close', () => stream.destroy());
    stream.pipe(res);
  });

  // Files work done on a device, then returns the child's whole record, so that
  // another tablet can pick up where the last one stopped.
  r.post('/sync', async (req, res) => {
    const user = await auth.userFrom(auth.bearer(req), 'sync');
    if (!user || user.status !== 'active') fail(401, 'sign_in');
    const { items } = parse(syncItems, req.body);
    const results = [];
    for (const item of items) results.push({ id: item.id, ...(await (item.kind === 'attempt' ? fileAttempt : fileReading)(db, user, item)) });
    if (items.length) live.people();
    res.json({ results, record: await studentRecord(db, user) });
  });
  return r;
}

// A tablet with a flat clock battery can be years out. Keep dates believable.
function believable(at) {
  const t = new Date(at).getTime(), now = Date.now();
  return new Date(t > now || t < now - 366 * 864e5 ? now : t).toISOString();
}

async function fileAttempt(db, user, a) {
  // A quiz removed after the child took it still counts.
  const paper = await db.one('SELECT questions FROM quiz_versions WHERE quiz_id = $1 AND version = $2', [a.quizId, a.version]);
  if (!paper) return { status: 'refused' };
  const { correct, total } = grade(paper.questions, a.answers);
  const saved = await db.query(
    `INSERT INTO attempts (id, user_id, quiz_id, version, answers, correct, total, finished_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (id) DO NOTHING RETURNING id`,
    [a.id, user.id, a.quizId, a.version, a.answers, correct, total, believable(a.at)]);
  return { status: saved.length ? 'saved' : 'already', correct, total };
}

async function fileReading(db, user, x) {
  if (!(await db.one('SELECT 1 FROM books WHERE id = $1', [x.bookId]))) return { status: 'refused' };
  await db.query(
    `INSERT INTO reading (user_id, book_id, page, pages, done, at) VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (user_id, book_id) DO UPDATE SET
       page = CASE WHEN EXCLUDED.at >= reading.at THEN EXCLUDED.page ELSE reading.page END,
       pages = EXCLUDED.pages, done = reading.done OR EXCLUDED.done, at = GREATEST(reading.at, EXCLUDED.at)`,
    [user.id, x.bookId, Math.min(x.page, x.pages), x.pages, x.done, believable(x.at)]);
  return { status: 'saved' };
}

export async function studentRecord(db, user) {
  const attempts = await db.query(
    `SELECT a.id, a.quiz_id AS "quizId", q.book_id AS "bookId", b.subject, a.correct, a.total, a.finished_at AS at
     FROM attempts a JOIN quizzes q ON q.id = a.quiz_id JOIN books b ON b.id = q.book_id
     WHERE a.user_id = $1 ORDER BY a.finished_at DESC LIMIT 500`, [user.id]);
  const reading = await db.query('SELECT book_id AS "bookId", page, pages, done, at FROM reading WHERE user_id = $1', [user.id]);
  return { attempts, reading, stamps: earnedStamps({ attempts, reading }) };
}
