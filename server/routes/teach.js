import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { createHash } from 'node:crypto';
import { parse, fail, note, newId } from '../http.js';
import { need, hashSecret, randomPassword } from '../auth.js';
import * as S from '../schemas.js';
import { bookOut, quizOut, mediaOut } from './library.js';
import { sniff } from '../storage.js';
import { MAX_UPLOAD, PDF_MAX, MEDIA_LIMITS } from '../../shared/limits.js';
import { teaches } from '../../shared/subjects.js';
import { percent } from '../../shared/grading.js';

export const byteLength = (json) => Buffer.byteLength(JSON.stringify(json));

export function teachRoutes({ db, storage, live }) {
  const r = Router();
  r.use(need('teacher'));
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_UPLOAD, files: 1, fields: 10, fieldSize: 10_000 } }).single('file');

  // ---- people ----
  r.get('/people', async (_req, res) => {
    const requests = await db.query(
      `SELECT u.id, u.name, u.username, u.grade, u.created_at AS at, t.name AS teacher, t.id AS "teacherId"
       FROM users u LEFT JOIN users t ON t.id = u.asked_teacher WHERE u.status = 'pending' ORDER BY u.created_at`);
    const students = await db.query(
      `SELECT u.id, u.name, u.username, u.grade, u.status, t.name AS "decidedBy" FROM users u LEFT JOIN users t ON t.id = u.decided_by
       WHERE u.role = 'student' AND u.status <> 'pending' ORDER BY u.grade, lower(u.name)`);
    const attempts = await db.query('SELECT user_id AS "userId", quiz_id AS "quizId", correct, total, finished_at AS at FROM attempts ORDER BY finished_at');
    const books = await db.query('SELECT user_id AS "userId", count(*) FILTER (WHERE done) AS done, max(at) AS at FROM reading GROUP BY user_id');
    res.json({
      requests, students: students.map((s) => summarise(s, attempts, books)),
      teachers: await db.query(`SELECT id, name FROM users WHERE role = 'teacher' ORDER BY created_at`),
    });
  });
  r.post('/requests/:id', async (req, res) => {
    const { approve } = parse(z.object({ approve: z.boolean() }), req.body);
    // Only a waiting request can be decided, so two teachers cannot undo each other.
    const user = await db.one(
      `UPDATE users SET status = $2, decided_by = $3, decided_at = now() WHERE id = $1 AND status = 'pending' RETURNING *`,
      [req.params.id, approve ? 'active' : 'rejected', req.user.id]);
    if (!user) fail(409, 'already_decided');
    await note(db, req.user, approve ? 'student.approved' : 'student.rejected', user.name);
    live.me(user.id, user.status); live.people();
    res.json({ ok: true });
  });
  const student = async (id) => (await db.one(`SELECT * FROM users WHERE id = $1 AND role = 'student'`, [id])) ?? fail(404, 'not_found');
  r.post('/students/:id/password', async (req, res) => {
    const s = await student(req.params.id);
    const password = randomPassword();
    await db.query('UPDATE users SET secret_hash = $2, token_version = token_version + 1, failed_logins = 0, locked_until = NULL WHERE id = $1', [s.id, await hashSecret(password)]);
    await note(db, req.user, 'student.password', s.name);
    live.me(s.id);
    res.json({ name: s.name, username: s.username, password }); // shown this once
  });
  r.delete('/students/:id', async (req, res) => {
    const s = await student(req.params.id);
    await db.query('DELETE FROM users WHERE id = $1', [s.id]);
    await note(db, req.user, 'student.removed', s.name);
    live.me(s.id); live.people();
    res.json({ ok: true });
  });
  r.get('/results', async (_req, res) => res.json(await quizResults(db)));
  r.get('/activity', async (_req, res) => res.json(await db.query(
    'SELECT id, at, actor_name AS actor, action, target FROM activity ORDER BY id DESC LIMIT 40')));

  // ---- books ----
  const theBook = async (id) => (await db.one('SELECT * FROM books WHERE id = $1 AND NOT removed', [id])) ?? fail(404, 'not_found');
  /** Yours to change: not built in, and not another teacher's. */
  const mine = async (req, table) => {
    const x = await db.one(`SELECT * FROM ${table} WHERE id = $1 AND NOT removed`, [req.params.id]);
    if (!x) fail(404, 'not_found');
    if (x.origin) fail(403, 'builtin');
    if (x.author_id !== req.user.id) fail(403, 'not_yours');
    return x;
  };
  const bump = `version = version + 1, updated_at = now(), rev = nextval('catalog_rev')`;
  const keepFile = async (q, file, mime) => {
    const id = newId();
    await storage.put(id, file.buffer, q);
    await q.query('INSERT INTO files (id, mime, size, sha256) VALUES ($1,$2,$3,$4)', [id, mime, file.size, createHash('sha256').update(file.buffer).digest('hex')]);
    return id;
  };
  const dropFiles = async (ids) => {
    for (const id of ids.filter(Boolean)) {
      await db.query('DELETE FROM files WHERE id = $1', [id]);
      await storage.remove(id).catch((e) => console.error(e));
    }
  };
  const pdfOnly = (file) => {
    if (sniff(file.buffer) !== 'application/pdf') fail(415, 'pdf_only');
    if (file.size > PDF_MAX) fail(413, 'too_big', { max: PDF_MAX });
  };
  const title = S.text(120);

  r.post('/books', upload, async (req, res) => {
    const b = parse(z.object({ grade: S.grade, subject: z.string(), title }), req.body);
    if (!teaches(b.grade, b.subject)) fail(400, 'no_subject');
    if (!req.file) fail(400, 'no_file');
    pdfOnly(req.file);
    const book = await db.tx(async (q) => {
      const fileId = await keepFile(q, req.file, 'application/pdf');
      return q.one(`INSERT INTO books (id, grade, subject, title, kind, file_id, size, author_id, author_name) VALUES ($1,$2,$3,$4,'pdf',$5,$6,$7,$8) RETURNING *`,
        [newId(), b.grade, b.subject, asJson(b.title), fileId, req.file.size, req.user.id, req.user.name]);
    });
    await note(db, req.user, 'book.added', b.title, { grade: b.grade, subject: b.subject });
    live.catalog(); live.people();
    res.status(201).json(bookOut(book));
  });
  r.put('/books/:id', upload, async (req, res) => {
    const old = await mine(req, 'books');
    const b = parse(z.object({ title }), req.body);
    if (req.file) pdfOnly(req.file);
    const book = await db.tx(async (q) => {
      const fileId = req.file ? await keepFile(q, req.file, 'application/pdf') : old.file_id;
      return q.one(`UPDATE books SET title = $2, file_id = $3, size = $4, ${bump} WHERE id = $1 RETURNING *`, [old.id, asJson(b.title), fileId, req.file?.size ?? old.size]);
    });
    if (req.file) await dropFiles([old.file_id]);
    await note(db, req.user, req.file ? 'book.replaced' : 'book.renamed', b.title);
    live.catalog(); live.people();
    res.json(bookOut(book));
  });
  r.delete('/books/:id', async (req, res) => {
    const old = await mine(req, 'books');
    const files = await db.tx(async (q) => {
      const media = await q.query('SELECT file_id FROM media WHERE book_id = $1 AND NOT removed', [old.id]);
      await q.query(`UPDATE media SET removed = true, file_id = NULL, ${bump} WHERE book_id = $1`, [old.id]);
      await q.query(`UPDATE quizzes SET removed = true, ${bump} WHERE book_id = $1`, [old.id]);
      await q.query(`UPDATE books SET removed = true, file_id = NULL, ${bump} WHERE id = $1`, [old.id]);
      return [old.file_id, ...media.map((m) => m.file_id)];
    });
    await dropFiles(files);
    await note(db, req.user, 'book.removed', plainTitle(old.title));
    live.catalog(); live.people();
    res.json({ ok: true });
  });

  // ---- quizzes ----
  const quizInput = z.object({ title, questions: S.questions });
  r.post('/quizzes', async (req, res) => {
    const b = parse(quizInput.extend({ bookId: S.id }), req.body);
    const book = await theBook(b.bookId);
    const quiz = await db.tx(async (q) => {
      const made = await q.one('INSERT INTO quizzes (id, book_id, title, questions, size, author_id, author_name) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',
        [newId(), book.id, asJson(b.title), b.questions.length, byteLength(b.questions), req.user.id, req.user.name]);
      await q.query('INSERT INTO quiz_versions VALUES ($1,1,$2)', [made.id, asJson(b.questions)]);
      return made;
    });
    await note(db, req.user, 'quiz.added', plainTitle(b.title));
    live.catalog(); live.people();
    res.status(201).json(quizOut(quiz));
  });
  r.put('/quizzes/:id', async (req, res) => {
    const old = await mine(req, 'quizzes');
    const b = parse(quizInput, req.body);
    const quiz = await db.tx(async (q) => {
      const now = await q.one(`UPDATE quizzes SET title = $2, questions = $3, size = $4, ${bump} WHERE id = $1 RETURNING *`,
        [old.id, asJson(b.title), b.questions.length, byteLength(b.questions)]);
      await q.query('INSERT INTO quiz_versions VALUES ($1,$2,$3)', [now.id, now.version, asJson(b.questions)]);
      return now;
    });
    await note(db, req.user, 'quiz.changed', plainTitle(b.title));
    live.catalog(); live.people();
    res.json(quizOut(quiz));
  });
  r.delete('/quizzes/:id', async (req, res) => {
    const old = await mine(req, 'quizzes');
    await db.query(`UPDATE quizzes SET removed = true, ${bump} WHERE id = $1`, [old.id]);
    await note(db, req.user, 'quiz.removed', plainTitle(old.title));
    live.catalog(); live.people();
    res.json({ ok: true });
  });

  // ---- photos and videos ----
  r.post('/media', upload, async (req, res) => {
    const b = parse(z.object({ bookId: S.id, title }), req.body);
    const book = await theBook(b.bookId);
    if (!req.file) fail(400, 'no_file');
    const mime = sniff(req.file.buffer);
    const rule = MEDIA_LIMITS[mime] ?? fail(415, 'media_only');
    if (req.file.size > rule.max) fail(413, 'too_big', { max: rule.max });
    const item = await db.tx(async (q) => {
      const fileId = await keepFile(q, req.file, mime);
      return q.one('INSERT INTO media (id, book_id, kind, title, file_id, size, author_id, author_name) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
        [newId(), book.id, rule.kind, asJson(b.title), fileId, req.file.size, req.user.id, req.user.name]);
    });
    await note(db, req.user, `${rule.kind}.added`, plainTitle(b.title));
    live.catalog(); live.people();
    res.status(201).json(mediaOut(item));
  });
  r.delete('/media/:id', async (req, res) => {
    const old = await mine(req, 'media');
    await db.query(`UPDATE media SET removed = true, file_id = NULL, ${bump} WHERE id = $1`, [old.id]);
    await dropFiles([old.file_id]);
    await note(db, req.user, `${old.kind}.removed`, plainTitle(old.title));
    live.catalog(); live.people();
    res.json({ ok: true });
  });

  // ---- full reset ----
  r.post('/reset', async (req, res) => {
    parse(z.object({ confirm: z.literal('RESET') }), req.body);
    const files = await db.tx(async (q) => {
      const uploaded = await q.query(
        `SELECT f.id FROM files f WHERE NOT EXISTS (SELECT 1 FROM media m WHERE m.file_id = f.id AND m.origin IS NOT NULL)
         AND NOT EXISTS (SELECT 1 FROM books b WHERE b.file_id = f.id AND b.origin IS NOT NULL)`);
      await q.query('DELETE FROM attempts');
      await q.query('DELETE FROM reading');
      for (const t of ['media', 'quizzes', 'books']) await q.query(`DELETE FROM ${t} WHERE origin IS NULL`);
      await q.query('DELETE FROM users');
      for (const f of uploaded) await q.query('DELETE FROM files WHERE id = $1', [f.id]);
      await q.query('TRUNCATE activity');
      await q.query('UPDATE school SET epoch = $1', [newId()]);
      return uploaded.map((f) => f.id);
    });
    for (const id of files) await storage.remove(id).catch((e) => console.error(e));
    live.reset();
    res.json({ ok: true });
  });
  return r;
}

// A bare string is valid JSON text only with its quotes on, and the two
// database drivers disagree about who adds them. So we always do.
const asJson = (v) => JSON.stringify(v);
const plainTitle = (t) => (typeof t === 'string' ? t : t.en ?? Object.values(t)[0]);

function summarise(s, attempts, books) {
  const own = attempts.filter((a) => a.userId === s.id);
  const best = new Map();
  for (const a of own) best.set(a.quizId, Math.max(best.get(a.quizId) ?? 0, percent(a.correct, a.total)));
  const read = books.find((b) => b.userId === s.id);
  const times = [own.at(-1)?.at, read?.at].filter(Boolean).map((t) => new Date(t));
  return {
    ...s, quizzes: best.size, booksDone: Number(read?.done ?? 0),
    average: best.size ? Math.round([...best.values()].reduce((n, p) => n + p, 0) / best.size) : null,
    lastSeen: times.length ? new Date(Math.max(...times)).toISOString() : null,
  };
}

/** For each quiz: how students did, and which questions to teach again. */
async function quizResults(db) {
  const attempts = await db.query('SELECT user_id AS "userId", quiz_id AS "quizId", version, answers, correct, total FROM attempts ORDER BY finished_at');
  const out = [];
  for (const quizId of new Set(attempts.map((a) => a.quizId))) {
    const quiz = await db.one(
      `SELECT q.id, q.title, q.version, q.removed, b.grade, b.subject, b.title AS book, v.questions
       FROM quizzes q JOIN books b ON b.id = q.book_id JOIN quiz_versions v ON v.quiz_id = q.id AND v.version = q.version WHERE q.id = $1`, [quizId]);
    if (quiz.removed) continue;
    const all = attempts.filter((a) => a.quizId === quizId);
    // First tries on the current paper show what was not understood; retakes
    // mostly show what was remembered from the explanation.
    const firsts = [...new Map([...all].reverse().map((a) => [a.userId, a])).values()].filter((a) => a.version === quiz.version);
    out.push({
      id: quiz.id, title: quiz.title, book: quiz.book, grade: quiz.grade, subject: quiz.subject, takers: new Set(all.map((a) => a.userId)).size, tries: all.length,
      average: Math.round(all.reduce((s, a) => s + percent(a.correct, a.total), 0) / all.length),
      questions: quiz.questions.map((q) => {
        const counts = q.options.map((_, i) => firsts.filter((a) => a.answers[q.id] === i).length);
        const slip = counts.map((n, i) => [n, i]).filter(([n, i]) => i !== q.answer && n > 0).sort((a, b) => b[0] - a[0])[0];
        return { id: q.id, text: q.text, asked: firsts.length, wrong: firsts.length - counts[q.answer], answer: q.options[q.answer], slip: slip ? { option: q.options[slip[1]], count: slip[0] } : null };
      }),
    });
  }
  return out.sort((a, b) => a.average - b.average);
}
