import { Router } from 'express';
import { timingSafeEqual, createHash } from 'node:crypto';
import { z } from 'zod';
import { parse, fail, note, newId } from '../http.js';
import { hashSecret, need } from '../auth.js';
import * as S from '../schemas.js';

const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 3)
  // The first whole letter, so that a Kannada vowel sign stays with its consonant.
  .map((w) => [...new Intl.Segmenter().segment(w)][0].segment.toUpperCase()).join('');

const digest = (s) => createHash('sha256').update(s.trim()).digest();
const same = (a, b) => timingSafeEqual(digest(a), digest(b));

export function authRoutes({ db, config, auth, live, limits }) {
  const r = Router();

  const profile = async (u) => {
    const by = u.decided_by ? await db.one('SELECT name FROM users WHERE id = $1', [u.decided_by]) : null;
    return {
      id: u.id, role: u.role, name: u.name, username: u.username, status: u.status, theme: u.theme,
      ...(u.role === 'teacher' ? { code: u.access_code } : { grade: u.grade, admin: by ? { name: by.name, initials: initials(by.name) } : null }),
    };
  };
  const open = async (u) => ({
    token: auth.token(u, 'session'), user: await profile(u),
    ...(u.status === 'active' ? { fileKey: auth.token(u, 'file') } : {}),
    ...(u.role === 'student' && u.status === 'active' ? { syncToken: auth.token(u, 'sync') } : {}),
  });
  const ownerOf = async (code) => (await db.one('SELECT id FROM users WHERE access_code = $1', [code])) ?? fail(404, 'no_code');

  r.post('/signup', limits.login, async (req, res) => {
    const { role, invite } = parse(z.object({ role: z.enum(['student', 'teacher']), invite: z.string().max(200).optional() }), req.body);
    if (role === 'teacher' && config.teacherInvite && !same(invite ?? '', config.teacherInvite)) fail(403, 'bad_invite');
    const b = parse(role === 'teacher'
      ? z.object({ name: S.personName, username: S.username, password: S.teacherPassword, code: S.accessCode })
      : z.object({ name: S.personName, username: S.username, password: S.studentPassword, code: S.accessCode, grade: S.grade }), req.body);
    const teacher = role === 'student' ? await ownerOf(b.code) : null;
    if (await db.one('SELECT 1 FROM users WHERE username = $1', [b.username])) fail(409, 'username_taken');
    if (role === 'teacher' && await db.one('SELECT 1 FROM users WHERE access_code = $1', [b.code])) fail(409, 'code_taken');
    const hash = await hashSecret(b.password);
    let user;
    try {
      user = role === 'teacher'
        ? await db.one(`INSERT INTO users (id, role, name, username, secret_hash, status, access_code) VALUES ($1,'teacher',$2,$3,$4,'active',$5) RETURNING *`,
          [newId(), b.name, b.username, hash, b.code])
        : await db.one(`INSERT INTO users (id, role, name, username, secret_hash, status, grade, asked_teacher) VALUES ($1,'student',$2,$3,$4,'pending',$5,$6) RETURNING *`,
          [newId(), b.name, b.username, hash, b.grade, teacher.id]);
    } catch (e) {
      if (e.code === '23505') fail(409, 'username_taken'); // two people, same moment
      throw e;
    }
    await note(db, user, role === 'teacher' ? 'teacher.joined' : 'student.asked', user.name);
    live.people();
    res.status(201).json(await open(user));
  });

  r.post('/login', limits.login, async (req, res) => {
    const b = parse(z.object({ role: z.enum(['student', 'teacher']), username: z.string().max(100), password: z.string().max(200) }), req.body);
    const user = await db.one('SELECT * FROM users WHERE username = $1', [b.username.normalize('NFKC').trim().toLowerCase()]);
    // Said plainly. Signing up already shows whether a name is taken, so hiding
    // it here protects nobody and leaves people guessing at their password.
    if (!user) fail(404, 'no_account');
    await auth.check(user, b.password);
    if (user.role !== b.role) fail(409, user.role === 'teacher' ? 'is_teacher' : 'is_student');
    res.json(await open(user));
  });

  r.get('/me', async (req, res) => {
    if (!req.user) fail(401, 'sign_in');
    res.json(await open(req.user));
  });

  /** After a refusal a student may ask again, perhaps with another teacher's code. */
  r.post('/again', limits.login, async (req, res) => {
    if (!req.user) fail(401, 'sign_in');
    if (req.user.status !== 'rejected') fail(409, 'wrong_state');
    const { code } = parse(z.object({ code: S.accessCode }), req.body);
    const teacher = await ownerOf(code);
    const user = await db.one(`UPDATE users SET status = 'pending', asked_teacher = $2, decided_by = NULL, decided_at = NULL WHERE id = $1 RETURNING *`, [req.user.id, teacher.id]);
    await note(db, user, 'student.asked', user.name);
    live.people(); live.me(user.id, 'pending');
    res.json(await open(user));
  });

  r.post('/theme', async (req, res) => {
    if (!req.user) fail(401, 'sign_in');
    const { theme } = parse(z.object({ theme: z.enum(['light', 'dark']) }), req.body);
    await db.query('UPDATE users SET theme = $2 WHERE id = $1', [req.user.id, theme]);
    res.json({ ok: true });
  });

  r.post('/password', limits.login, need(), async (req, res) => {
    const b = parse(z.object({ current: z.string().max(200), next: req.user.role === 'teacher' ? S.teacherPassword : S.studentPassword }), req.body);
    await auth.check(req.user, b.current);
    const user = await db.one('UPDATE users SET secret_hash = $2, token_version = token_version + 1 WHERE id = $1 RETURNING *', [req.user.id, await hashSecret(b.next)]);
    res.json(await open(user));
  });

  r.post('/code', need('teacher'), async (req, res) => {
    const { code } = parse(z.object({ code: S.accessCode }), req.body);
    if (await db.one('SELECT 1 FROM users WHERE access_code = $1 AND id <> $2', [code, req.user.id])) fail(409, 'code_taken');
    const user = await db.one('UPDATE users SET access_code = $2 WHERE id = $1 RETURNING *', [req.user.id, code]);
    await note(db, user, 'code.changed');
    live.me(user.id);
    res.json({ user: await profile(user) });
  });
  return r;
}
