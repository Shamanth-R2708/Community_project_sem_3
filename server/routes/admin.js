import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { parse, fail, audit, newId } from '../http.js';
import { need, hashSecret, randomPassword, randomClassCode } from '../auth.js';
import * as S from '../schemas.js';
import { listing } from '../content.js';
import { packIdentity, makePack, openPack, installPack } from '../packs.js';
import { MAX_PACK } from '../../shared/limits.js';

export function adminRoutes({ db, storage, config }) {
  const r = Router();
  const admin = need('admin');
  const identity = packIdentity(config.packKey);
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_PACK, files: 1, fields: 4 } });

  // ---- schools, classes, staff ----
  r.get('/people', admin, async (_req, res) => {
    res.json({
      schools: await db.query('SELECT id, name, place FROM schools ORDER BY created_at, id'),
      classes: await db.query(
        `SELECT c.id, c.school_id AS "schoolId", c.grade, c.section, c.code,
           (SELECT count(*) FROM users u WHERE u.class_id = c.id AND u.active) AS students
         FROM classes c ORDER BY c.grade, c.section`),
      staff: await db.query(
        `SELECT id, role, name, username, school_id AS "schoolId", active, must_change AS "mustChange" FROM users WHERE role <> 'student' ORDER BY role, name`),
      teaching: await db.query('SELECT class_id AS "classId", user_id AS "userId" FROM class_teachers'),
    });
  });

  r.post('/schools', admin, async (req, res) => {
    const b = parse(z.object({ name: S.text(160), place: z.string().trim().max(120).default('') }), req.body);
    const id = newId();
    await db.query('INSERT INTO schools (id, name, place) VALUES ($1,$2,$3)', [id, b.name, b.place]);
    await audit(db, req, 'school.added', id, { name: b.name });
    res.status(201).json({ id });
  });

  r.post('/classes', admin, async (req, res) => {
    const b = parse(z.object({ schoolId: S.id, grade: z.number().int().min(1).max(8), section: z.string().trim().toUpperCase().regex(/^[A-Z]$/) }), req.body);
    if (!(await db.one('SELECT 1 FROM schools WHERE id = $1', [b.schoolId]))) fail(400, 'invalid');
    if (await db.one('SELECT 1 FROM classes WHERE school_id = $1 AND grade = $2 AND section = $3', [b.schoolId, b.grade, b.section])) fail(409, 'exists');
    const id = newId();
    const code = randomClassCode();
    await db.query('INSERT INTO classes (id, school_id, grade, section, code) VALUES ($1,$2,$3,$4,$5)', [id, b.schoolId, b.grade, b.section, code]);
    await audit(db, req, 'class.added', id, { grade: b.grade, section: b.section });
    res.status(201).json({ id, code });
  });

  r.put('/classes/:id/teachers', admin, async (req, res) => {
    const c = await db.one('SELECT * FROM classes WHERE id = $1', [req.params.id]);
    if (!c) fail(404, 'not_found');
    const { userIds } = parse(z.object({ userIds: z.array(S.id).max(40) }), req.body);
    for (const u of userIds) {
      if (!(await db.one(`SELECT 1 FROM users WHERE id = $1 AND role = 'teacher' AND school_id = $2`, [u, c.school_id]))) fail(400, 'invalid');
    }
    await db.tx(async (q) => {
      await q.query('DELETE FROM class_teachers WHERE class_id = $1', [c.id]);
      for (const u of new Set(userIds)) await q.query('INSERT INTO class_teachers VALUES ($1,$2)', [c.id, u]);
      await audit(q, req, 'class.teachers', c.id, { count: userIds.length });
    });
    res.json({ ok: true });
  });

  r.post('/staff', admin, async (req, res) => {
    const b = parse(z.object({ role: z.enum(['teacher', 'admin']), name: S.personName, username: S.username, schoolId: S.id.nullable().default(null) })
      .refine((x) => x.role === 'admin' || x.schoolId, 'a teacher needs a school'), req.body);
    if (b.schoolId && !(await db.one('SELECT 1 FROM schools WHERE id = $1', [b.schoolId]))) fail(400, 'invalid');
    if (await db.one('SELECT 1 FROM users WHERE username = $1', [b.username])) fail(409, 'exists');
    const password = randomPassword();
    const id = newId();
    await db.query(
      `INSERT INTO users (id, role, name, username, school_id, secret_hash, must_change) VALUES ($1,$2,$3,$4,$5,$6,true)`,
      [id, b.role, b.name, b.username, b.role === 'admin' ? null : b.schoolId, await hashSecret(password)]);
    await audit(db, req, 'staff.added', b.username, { role: b.role });
    res.status(201).json({ id, username: b.username, password });
  });

  r.post('/staff/:id/reset', admin, async (req, res) => {
    const password = randomPassword();
    const u = await db.one(
      `UPDATE users SET secret_hash=$2, must_change=true, token_version=token_version+1, failed_logins=0, locked_until=NULL
       WHERE id=$1 AND role <> 'student' RETURNING username`, [req.params.id, await hashSecret(password)]);
    if (!u) fail(404, 'not_found');
    await audit(db, req, 'staff.password_reset', u.username);
    res.json({ username: u.username, password });
  });

  r.patch('/staff/:id', admin, async (req, res) => {
    const { active } = parse(z.object({ active: z.boolean() }), req.body);
    if (req.params.id === req.user.id) fail(409, 'not_yourself');
    const u = await db.one(
      `UPDATE users SET active=$2, token_version=token_version+1 WHERE id=$1 AND role <> 'student' RETURNING username`, [req.params.id, active]);
    if (!u) fail(404, 'not_found');
    await audit(db, req, active ? 'staff.enabled' : 'staff.disabled', u.username);
    res.json({ ok: true });
  });

  // ---- review of work teachers want every school to have ----
  r.get('/review', admin, async (_req, res) => {
    const q = (t) => db.query(
      `SELECT t.*, s.name AS school FROM ${t} t LEFT JOIN schools s ON s.id = t.school_id WHERE t.status = 'pending' ORDER BY t.updated_at`);
    const out = (x) => ({ ...listing(x), school: x.school });
    res.json({ resources: (await q('resources')).map(out), quizzes: (await q('quizzes')).map(out) });
  });
  r.post('/review/:table/:id', admin, async (req, res) => {
    if (!['resources', 'quizzes'].includes(req.params.table)) fail(404, 'not_found');
    const b = parse(z.object({ approve: z.boolean(), version: z.number().int(), note: z.string().trim().max(500).default('') }), req.body);
    // `version` makes sure the approved text is the text the reviewer read.
    const item = await db.one(
      `UPDATE ${req.params.table} SET status='published', scope=$2, review_note=$3, rev=nextval('catalog_rev')
       WHERE id=$1 AND status='pending' AND version=$4 RETURNING id, title`,
      [req.params.id, b.approve ? 'all' : 'school', b.note, b.version]);
    if (!item) fail(409, 'wrong_state');
    await audit(db, req, b.approve ? 'review.approved' : 'review.returned', item.id, { title: item.title, note: b.note });
    res.json({ ok: true });
  });

  r.get('/audit', admin, async (req, res) => {
    const before = Number(req.query.before) || null;
    res.json(await db.query(
      `SELECT id, at, actor_name AS actor, action, target, detail, ip FROM audit_log WHERE $1::bigint IS NULL OR id < $1 ORDER BY id DESC LIMIT 50`, [before]));
  });

  // ---- content packs ----
  r.get('/packs', admin, async (_req, res) => res.json({
    fingerprint: identity.fingerprint,
    trusted: await db.query('SELECT fingerprint, label, added_at AS "addedAt" FROM trusted_keys ORDER BY added_at'),
  }));
  r.post('/packs/export', need('teacher', 'admin'), async (req, res) => {
    const b = parse(z.object({ chapterIds: z.array(S.id).min(1).max(300), label: z.string().trim().min(1).max(120) }), req.body);
    const bytes = await makePack({ db, storage, identity, user: req.user, ...b });
    await audit(db, req, 'pack.exported', b.label, { chapters: b.chapterIds.length, bytes: bytes.length });
    res.set({ 'Content-Type': 'application/zip', 'Content-Disposition': 'attachment; filename="lessons.pustaka"' }).send(bytes);
  });
  r.post('/packs/check', admin, upload.single('file'), async (req, res) => {
    if (!req.file) fail(400, 'no_file');
    res.json(await describe(openPack(req.file.buffer)));
  });
  r.post('/packs/import', admin, upload.single('file'), async (req, res) => {
    if (!req.file) fail(400, 'no_file');
    const pack = openPack(req.file.buffer);
    const d = await describe(pack);
    if (!d.trusted) {
      // Trust is a decision about one named key, not a tick box for "yes".
      if (req.body?.trust !== pack.fingerprint) fail(409, 'unknown_signer', d);
      await db.query('INSERT INTO trusted_keys (fingerprint, label, public_key, added_by) VALUES ($1,$2,$3,$4)',
        [pack.fingerprint, pack.manifest.label, pack.publicKey, req.user.id]);
      await audit(db, req, 'pack.signer_trusted', pack.fingerprint, { label: pack.manifest.label });
    }
    const tally = await installPack({ db, storage, pack });
    await audit(db, req, 'pack.imported', pack.manifest.label, { ...tally, fingerprint: pack.fingerprint });
    res.json(tally);
  });
  const describe = async ({ manifest, fingerprint, publicKey }) => ({
    label: manifest.label, madeAt: manifest.madeAt, fingerprint,
    trusted: fingerprint === identity.fingerprint
      || !!(await db.one('SELECT 1 FROM trusted_keys WHERE fingerprint = $1 AND public_key = $2', [fingerprint, publicKey])),
    chapters: manifest.chapters.map((c) => ({ id: c.id, grade: c.grade, title: c.title, items: c.resources.length + c.quizzes.length })),
  });

  return r;
}
