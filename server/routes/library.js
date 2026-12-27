import { Router } from 'express';
import { fail, parse } from '../http.js';
import { visibleSql, canSee, listing, chapterOut } from '../content.js';
import { syncItems } from '../schemas.js';
import { grade } from '../../shared/grading.js';
import { earnedStamps } from '../../shared/stamps.js';

export function libraryRoutes({ db, auth, storage }) {
  const r = Router();

  // The catalogue is small and lives on the device. After the first visit only
  // rows changed since the device's cursor travel over the network.
  r.get('/catalog', async (req, res) => {
    const school = req.user?.school_id ?? null;
    const scope = school ?? 'public';
    const since = req.query.scope === scope ? Math.max(0, Number(req.query.since) || 0) : 0;
    const { cursor } = await db.one(
      `SELECT GREATEST((SELECT COALESCE(max(rev),0) FROM chapters), (SELECT COALESCE(max(rev),0) FROM resources),
                       (SELECT COALESCE(max(rev),0) FROM quizzes)) AS cursor`);
    const changed = (table) => db.query(
      `SELECT *, ${visibleSql(2)} AS visible FROM ${table} WHERE rev > $1 ORDER BY rev`, [since, school]);
    const [subjects, chapters, resources, quizzes] = [
      await db.query('SELECT id, name FROM subjects ORDER BY sort'),
      await db.query('SELECT * FROM chapters WHERE rev > $1', [since]),
      await changed('resources'), await changed('quizzes'),
    ];
    const gone = (rows) => (since ? rows.filter((x) => !x.visible).map((x) => x.id) : []);
    res.json({
      cursor: Number(cursor), scope, full: !since, subjects,
      chapters: chapters.map(chapterOut),
      resources: resources.filter((x) => x.visible).map(listing),
      quizzes: quizzes.filter((x) => x.visible).map(listing),
      removed: { resources: gone(resources), quizzes: gone(quizzes) },
    });
  });

  r.get('/resources/:id', async (req, res) => {
    const item = await db.one('SELECT * FROM resources WHERE id = $1', [req.params.id]);
    if (!canSee(item, req.user)) fail(404, 'not_found');
    res.json({ ...listing(item), body: item.body });
  });

  // Answers travel with the paper: marks must appear with no network. These are
  // practice papers, so that is a fair trade; see docs/security.md.
  r.get('/quizzes/:id', async (req, res) => {
    const item = await db.one('SELECT * FROM quizzes WHERE id = $1', [req.params.id]);
    if (!canSee(item, req.user)) fail(404, 'not_found');
    const v = await db.one('SELECT questions FROM quiz_versions WHERE quiz_id = $1 AND version = $2', [item.id, item.version]);
    res.json({ ...listing(item), questions: v.questions });
  });

  r.get('/files/:id', async (req, res) => {
    const file = await db.one('SELECT * FROM files WHERE id = $1', [req.params.id]);
    const owners = file ? await db.query('SELECT * FROM resources WHERE file_id = $1', [file.id]) : [];
    if (!owners.some((o) => canSee(o, req.user))) fail(404, 'not_found');
    res.set({
      'Content-Type': file.mime,
      'Content-Disposition': 'inline',
      'Cache-Control': 'private, max-age=31536000, immutable',
      'Accept-Ranges': 'bytes',
      'Content-Security-Policy': "default-src 'none'; sandbox",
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

  // Files work done on a device, then returns the child's whole record so a
  // different tablet can pick up where the last one stopped.
  r.post('/sync', async (req, res) => {
    const token = /^Bearer (.+)$/.exec(req.get('authorization') ?? '')?.[1];
    const user = await auth.userFromSyncToken(token);
    if (!user || user.role !== 'student') fail(401, 'sign_in');
    const { items } = parse(syncItems, req.body);
    const results = [];
    for (const item of items) results.push({ id: item.id, ...(await (item.kind === 'attempt' ? fileAttempt : fileReading)(db, user, item)) });
    res.json({ results, record: await studentRecord(db, user) });
  });

  return r;
}

// A tablet with a flat clock battery can be years out. Keep dates believable.
function believable(at) {
  const t = new Date(at).getTime();
  const now = Date.now();
  return new Date(t > now || t < now - 366 * 864e5 ? now : t).toISOString();
}

async function fileAttempt(db, user, a) {
  const paper = await db.one(
    `SELECT v.questions, q.status, q.scope, q.school_id, q.author_id FROM quiz_versions v JOIN quizzes q ON q.id = v.quiz_id
     WHERE v.quiz_id = $1 AND v.version = $2`, [a.quizId, a.version]);
  // A quiz withdrawn after the child took it still counts; a draft never did.
  if (!paper || paper.status === 'draft' || !(paper.scope === 'all' || paper.school_id === user.school_id)) return { status: 'refused' };
  const { correct, total } = grade(paper.questions, a.answers);
  const saved = await db.query(
    `INSERT INTO attempts (id, user_id, quiz_id, version, answers, correct, total, finished_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (id) DO NOTHING RETURNING id`,
    [a.id, user.id, a.quizId, a.version, a.answers, correct, total, believable(a.at)]);
  return { status: saved.length ? 'saved' : 'already', correct, total };
}

async function fileReading(db, user, x) {
  const item = await db.one('SELECT status, scope, school_id FROM resources WHERE id = $1', [x.resourceId]);
  if (!item || item.status === 'draft' || !(item.scope === 'all' || item.school_id === user.school_id)) return { status: 'refused' };
  await db.query(
    `INSERT INTO reading (user_id, resource_id, page, pages, done, at) VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (user_id, resource_id) DO UPDATE SET
       page = CASE WHEN EXCLUDED.at >= reading.at THEN EXCLUDED.page ELSE reading.page END,
       pages = EXCLUDED.pages, done = reading.done OR EXCLUDED.done, at = GREATEST(reading.at, EXCLUDED.at)`,
    [user.id, x.resourceId, Math.min(x.page, x.pages), x.pages, x.done, believable(x.at)]);
  return { status: 'saved' };
}

export async function studentRecord(db, user) {
  const attempts = await db.query(
    `SELECT a.id, a.quiz_id AS "quizId", c.subject_id AS subject, a.correct, a.total, a.finished_at AS at
     FROM attempts a JOIN quizzes q ON q.id = a.quiz_id JOIN chapters c ON c.id = q.chapter_id
     WHERE a.user_id = $1 ORDER BY a.finished_at DESC LIMIT 500`, [user.id]);
  const reading = await db.query(
    `SELECT resource_id AS "resourceId", page, pages, done, at FROM reading WHERE user_id = $1`, [user.id]);
  const assignments = await db.query(
    `SELECT id, chapter_id AS "chapterId", note, due FROM assignments WHERE class_id = $1 ORDER BY due NULLS LAST, created_at DESC`, [user.class_id]);
  return { attempts, reading, assignments, stamps: earnedStamps({ attempts, reading }) };
}
