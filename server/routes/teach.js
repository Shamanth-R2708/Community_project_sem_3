import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { createHash } from 'node:crypto';
import { parse, fail, audit, newId } from '../http.js';
import { need, hashSecret, randomPin } from '../auth.js';
import * as S from '../schemas.js';
import { canSee, listing, chapterOut, byteLength } from '../content.js';
import { sniff } from '../storage.js';
import { UPLOAD_LIMITS, MAX_UPLOAD } from '../../shared/limits.js';
import { percent } from '../../shared/grading.js';

const TABLES = { resources: 'resources', quizzes: 'quizzes' };

export function teachRoutes({ db, storage }) {
  const r = Router();
  r.use(need('teacher', 'admin'));
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_UPLOAD, files: 1, fields: 10 } });

  // ---- classes ----
  const classFor = async (req, classId) => {
    const c = await db.one('SELECT * FROM classes WHERE id = $1', [classId]);
    if (!c) fail(404, 'not_found');
    if (req.user.role === 'admin') return c;
    if (!(await db.one('SELECT 1 FROM class_teachers WHERE class_id = $1 AND user_id = $2', [c.id, req.user.id]))) fail(404, 'not_found');
    return c;
  };
  const studentFor = async (req, studentId) => {
    const s = await db.one(`SELECT * FROM users WHERE id = $1 AND role = 'student'`, [studentId]);
    if (!s) fail(404, 'not_found');
    await classFor(req, s.class_id);
    return s;
  };

  r.get('/classes', async (req, res) => {
    res.json(await db.query(
      `SELECT c.id, c.grade, c.section, c.code, s.name AS school,
              (SELECT count(*) FROM users u WHERE u.class_id = c.id AND u.active) AS students,
              (SELECT count(DISTINCT a.user_id) FROM attempts a JOIN users u ON u.id = a.user_id
                WHERE u.class_id = c.id AND a.finished_at > now() - interval '7 days') AS "activeThisWeek"
       FROM classes c JOIN schools s ON s.id = c.school_id
       WHERE $1 OR EXISTS (SELECT 1 FROM class_teachers t WHERE t.class_id = c.id AND t.user_id = $2)
       ORDER BY s.id, c.grade, c.section`, [req.user.role === 'admin', req.user.id]));
  });

  r.get('/classes/:id', async (req, res) => {
    const c = await classFor(req, req.params.id);
    const students = await db.query(
      `SELECT id, name, roll_no AS "rollNo" FROM users WHERE class_id = $1 AND role = 'student' AND active ORDER BY roll_no`, [c.id]);
    const attempts = await db.query(
      `SELECT a.user_id AS "userId", a.quiz_id AS "quizId", a.version, a.answers, a.correct, a.total, a.finished_at AS at
       FROM attempts a JOIN users u ON u.id = a.user_id WHERE u.class_id = $1 AND u.active ORDER BY a.finished_at`, [c.id]);
    const books = await db.query(
      `SELECT r.user_id AS "userId", count(*) FILTER (WHERE r.done) AS done, max(r.at) AS at
       FROM reading r JOIN users u ON u.id = r.user_id WHERE u.class_id = $1 GROUP BY r.user_id`, [c.id]);
    const assignments = await db.query(
      `SELECT id, chapter_id AS "chapterId", note, due FROM assignments WHERE class_id = $1 ORDER BY due NULLS LAST`, [c.id]);
    res.json({
      class: { id: c.id, grade: c.grade, section: c.section, code: c.code },
      students: students.map((s) => summarise(s, attempts, books)),
      quizzes: await quizSummaries(db, attempts), assignments,
    });
  });

  r.post('/classes/:id/students', async (req, res) => {
    const c = await classFor(req, req.params.id);
    const { names } = parse(z.object({ names: z.array(S.personName).min(1).max(80) }), req.body);
    const { last } = await db.one(`SELECT COALESCE(max(roll_no),0) AS last FROM users WHERE class_id = $1 AND active`, [c.id]);
    const made = await Promise.all(names.map(async (name, i) => {
      const pin = randomPin();
      return { id: newId(), name, rollNo: last + i + 1, pin, hash: await hashSecret(pin) };
    }));
    await db.tx(async (q) => {
      for (const s of made) {
        await q.query(`INSERT INTO users (id, role, name, school_id, class_id, roll_no, secret_hash) VALUES ($1,'student',$2,$3,$4,$5,$6)`,
          [s.id, s.name, c.school_id, c.id, s.rollNo, s.hash]);
      }
      await audit(q, req, 'students.added', c.code, { count: made.length });
    });
    res.status(201).json(made.map(({ hash, ...s }) => s)); // PINs are shown this once
  });

  r.post('/students/:id/pin', async (req, res) => {
    const s = await studentFor(req, req.params.id);
    const pin = randomPin();
    await db.query(`UPDATE users SET secret_hash = $2, token_version = token_version + 1, failed_logins = 0, locked_until = NULL WHERE id = $1`,
      [s.id, await hashSecret(pin)]);
    await audit(db, req, 'student.pin_reset', s.id);
    res.json({ id: s.id, name: s.name, rollNo: s.roll_no, pin });
  });

  r.patch('/students/:id', async (req, res) => {
    const s = await studentFor(req, req.params.id);
    const b = parse(z.object({ name: S.personName.optional(), active: z.literal(false).optional() }), req.body);
    if (b.name) await db.query('UPDATE users SET name = $2 WHERE id = $1', [s.id, b.name]);
    if (b.active === false) {
      await db.query('UPDATE users SET active = false, token_version = token_version + 1 WHERE id = $1', [s.id]);
      await audit(db, req, 'student.removed', s.id);
    }
    res.json({ ok: true });
  });

  r.post('/classes/:id/assignments', async (req, res) => {
    const c = await classFor(req, req.params.id);
    const b = parse(z.object({ chapterId: S.id, note: z.string().trim().max(300).default(''), due: z.string().date().nullable().default(null) }), req.body);
    if (!(await db.one('SELECT 1 FROM chapters WHERE id = $1', [b.chapterId]))) fail(400, 'invalid');
    await db.query(
      `INSERT INTO assignments (id, class_id, chapter_id, note, due, created_by) VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (class_id, chapter_id) DO UPDATE SET note = EXCLUDED.note, due = EXCLUDED.due`,
      [newId(), c.id, b.chapterId, b.note, b.due, req.user.id]);
    res.status(201).json({ ok: true });
  });
  r.delete('/assignments/:id', async (req, res) => {
    const a = await db.one('SELECT * FROM assignments WHERE id = $1', [req.params.id]);
    if (!a) fail(404, 'not_found');
    await classFor(req, a.class_id);
    await db.query('DELETE FROM assignments WHERE id = $1', [a.id]);
    res.json({ ok: true });
  });

  // ---- content ----
  const mine = async (req, table, itemId) => {
    const item = await db.one(`SELECT * FROM ${table} WHERE id = $1`, [itemId]);
    if (!item || !canSee(item, req.user)) fail(404, 'not_found');
    if (item.author_id !== req.user.id && req.user.role !== 'admin') fail(403, 'not_allowed');
    return item;
  };
  const chapterExists = async (cid) => { if (!(await db.one('SELECT 1 FROM chapters WHERE id = $1', [cid]))) fail(400, 'invalid'); };
  // Work shared with every school goes back to the reviewer when it changes.
  const afterEdit = `status = CASE WHEN scope = 'all' AND school_id IS NOT NULL THEN 'pending' ELSE status END,
    scope = CASE WHEN school_id IS NOT NULL THEN 'school' ELSE scope END`;

  r.get('/content', async (req, res) => {
    const own = (t) => db.query(
      `SELECT * FROM ${t} WHERE author_id = $1 AND status <> 'hidden' ORDER BY updated_at DESC`, [req.user.id]);
    const add = (x) => ({ ...listing(x), reviewNote: x.review_note });
    res.json({
      resources: (await own('resources')).map(add), quizzes: (await own('quizzes')).map(add),
      chapters: (await db.query('SELECT * FROM chapters ORDER BY grade, subject_id, number')).map(chapterOut),
      subjects: await db.query('SELECT id, name FROM subjects ORDER BY sort'),
    });
  });

  r.post('/chapters', async (req, res) => {
    const b = parse(z.object({ grade: z.number().int().min(1).max(8), subject: S.id, title: S.text(160), summary: S.maybeText(400).default({}) }), req.body);
    if (!(await db.one('SELECT 1 FROM subjects WHERE id = $1', [b.subject]))) fail(400, 'invalid');
    const c = await db.one(
      `INSERT INTO chapters (id, grade, subject_id, number, title, summary)
       VALUES ($1,$2,$3,(SELECT COALESCE(max(number),0)+1 FROM chapters WHERE grade=$2 AND subject_id=$3),$4,$5) RETURNING *`,
      [newId(), b.grade, b.subject, b.title, b.summary]);
    await audit(db, req, 'chapter.added', c.id);
    res.status(201).json(chapterOut(c));
  });

  const noteInput = z.object({ chapterId: S.id, title: S.text(160), licence: S.licence, body: S.noteBody });
  r.post('/notes', async (req, res) => {
    const b = parse(noteInput, req.body);
    await chapterExists(b.chapterId);
    const item = await db.one(
      `INSERT INTO resources (id, chapter_id, kind, title, body, size, licence, author_id, author_name, school_id)
       VALUES ($1,$2,'note',$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [newId(), b.chapterId, b.title, b.body, byteLength(b.body), b.licence, req.user.id, req.user.name, req.user.school_id]);
    res.status(201).json(listing(item));
  });
  r.put('/notes/:id', async (req, res) => {
    const item = await mine(req, 'resources', req.params.id);
    if (item.kind !== 'note') fail(400, 'invalid');
    const b = parse(noteInput, req.body);
    await chapterExists(b.chapterId);
    res.json(listing(await db.one(
      `UPDATE resources SET chapter_id=$2, title=$3, body=$4, size=$5, licence=$6, version=version+1, updated_at=now(),
         rev=nextval('catalog_rev'), ${afterEdit} WHERE id=$1 RETURNING *`,
      [item.id, b.chapterId, b.title, b.body, byteLength(b.body), b.licence])));
  });

  r.post('/files', upload.single('file'), async (req, res) => {
    let meta;
    try { meta = JSON.parse(req.body?.meta ?? ''); } catch { fail(400, 'invalid'); }
    const b = parse(z.object({ chapterId: S.id, title: S.text(160), licence: S.licence }), meta);
    if (!req.file) fail(400, 'no_file');
    const mime = sniff(req.file.buffer);
    const rule = UPLOAD_LIMITS[mime];
    if (!rule || rule.kind === 'image') fail(415, 'file_type');
    if (req.file.size > rule.max) fail(413, 'too_big', { max: rule.max });
    await chapterExists(b.chapterId);
    const fileId = newId();
    await storage.put(fileId, req.file.buffer);
    const sha = createHash('sha256').update(req.file.buffer).digest('hex');
    const item = await db.tx(async (q) => {
      await q.query('INSERT INTO files (id, mime, size, sha256) VALUES ($1,$2,$3,$4)', [fileId, mime, req.file.size, sha]);
      const made = await q.one(
        `INSERT INTO resources (id, chapter_id, kind, title, file_id, size, licence, author_id, author_name, school_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
        [newId(), b.chapterId, rule.kind, b.title, fileId, req.file.size, b.licence, req.user.id, req.user.name, req.user.school_id]);
      await audit(q, req, 'file.uploaded', made.id, { mime, size: req.file.size });
      return made;
    });
    res.status(201).json(listing(item));
  });

  const quizInput = z.object({ chapterId: S.id, title: S.text(160), licence: S.licence, questions: S.questions });
  r.post('/quizzes', async (req, res) => {
    const b = parse(quizInput, req.body);
    await chapterExists(b.chapterId);
    const item = await db.tx(async (q) => {
      const made = await q.one(
        `INSERT INTO quizzes (id, chapter_id, title, questions, size, licence, author_id, author_name, school_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [newId(), b.chapterId, b.title, b.questions.length, byteLength(b.questions), b.licence, req.user.id, req.user.name, req.user.school_id]);
      await q.query('INSERT INTO quiz_versions VALUES ($1,1,$2)', [made.id, b.questions]);
      return made;
    });
    res.status(201).json(listing(item));
  });
  r.put('/quizzes/:id', async (req, res) => {
    const old = await mine(req, 'quizzes', req.params.id);
    const b = parse(quizInput, req.body);
    await chapterExists(b.chapterId);
    const item = await db.tx(async (q) => {
      const now = await q.one(
        `UPDATE quizzes SET chapter_id=$2, title=$3, questions=$4, size=$5, licence=$6, version=version+1, updated_at=now(),
           rev=nextval('catalog_rev'), ${afterEdit} WHERE id=$1 RETURNING *`,
        [old.id, b.chapterId, b.title, b.questions.length, byteLength(b.questions), b.licence]);
      await q.query('INSERT INTO quiz_versions VALUES ($1,$2,$3)', [now.id, now.version, b.questions]);
      return now;
    });
    res.json(listing(item));
  });

  // draft -> published in my school -> (asked to share) pending; or taken down.
  const MOVES = {
    publish: { from: ['draft'], to: 'published' },
    unpublish: { from: ['published', 'pending'], to: 'draft' },
    share: { from: ['published'], to: 'pending' },
    remove: { from: ['draft', 'published', 'pending'], to: 'hidden' },
  };
  r.post('/:table/:id/status', async (req, res) => {
    const table = Object.hasOwn(TABLES, req.params.table) ? TABLES[req.params.table] : fail(404, 'not_found');
    const { move } = parse(z.object({ move: z.enum(Object.keys(MOVES)) }), req.body);
    const item = await mine(req, table, req.params.id);
    if (!item.school_id && move !== 'remove' && !(req.user.role === 'admin' && move === 'publish')) fail(409, 'wrong_state');
    if (!MOVES[move].from.includes(item.status) || (move === 'share' && item.scope === 'all')) fail(409, 'wrong_state');
    // An administrator belongs to no school, so what they publish is for everyone.
    const scope = item.school_id ? 'school' : 'all';
    const now = await db.one(
      `UPDATE ${table} SET status=$2, scope=$3, review_note='', updated_at=now(), rev=nextval('catalog_rev') WHERE id=$1 RETURNING *`,
      [item.id, MOVES[move].to, scope]);
    await audit(db, req, `content.${move}`, item.id, { title: item.title });
    res.json(listing(now));
  });

  return r;
}

function summarise(student, attempts, books) {
  const own = attempts.filter((a) => a.userId === student.id);
  const best = new Map();
  for (const a of own) best.set(a.quizId, Math.max(best.get(a.quizId) ?? 0, percent(a.correct, a.total)));
  const read = books.find((b) => b.userId === student.id);
  const times = [own.at(-1)?.at, read?.at].filter(Boolean).map((t) => new Date(t));
  return {
    ...student, quizzes: best.size, tries: own.length, booksDone: Number(read?.done ?? 0),
    average: best.size ? Math.round([...best.values()].reduce((s, p) => s + p, 0) / best.size) : null,
    lastSeen: times.length ? new Date(Math.max(...times)).toISOString() : null,
  };
}

/** For each quiz: how the class did, and which questions to teach again. */
async function quizSummaries(db, attempts) {
  const out = [];
  for (const quizId of new Set(attempts.map((a) => a.quizId))) {
    const quiz = await db.one('SELECT id, title, chapter_id, version FROM quizzes WHERE id = $1', [quizId]);
    const { questions } = await db.one('SELECT questions FROM quiz_versions WHERE quiz_id = $1 AND version = $2', [quizId, quiz.version]);
    const all = attempts.filter((a) => a.quizId === quizId);
    // First tries on the current paper show what was not understood; retakes
    // mostly show what was remembered from the explanation.
    const firsts = [...new Map([...all].reverse().map((a) => [a.userId, a])).values()].filter((a) => a.version === quiz.version);
    out.push({
      id: quiz.id, title: quiz.title, chapterId: quiz.chapter_id, takers: new Set(all.map((a) => a.userId)).size, tries: all.length,
      average: Math.round(all.reduce((s, a) => s + percent(a.correct, a.total), 0) / all.length),
      questions: questions.map((q) => {
        const counts = q.options.map((_, i) => firsts.filter((a) => a.answers[q.id] === i).length);
        const wrong = firsts.length - counts[q.answer];
        const slip = counts.map((n, i) => [n, i]).filter(([n, i]) => i !== q.answer && n > 0).sort((a, b) => b[0] - a[0])[0];
        return { id: q.id, text: q.text, asked: firsts.length, wrong, answer: q.options[q.answer], commonSlip: slip ? { option: q.options[slip[1]], count: slip[0] } : null };
      }),
    });
  }
  return out.sort((a, b) => a.average - b.average);
}
