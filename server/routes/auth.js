import { Router } from 'express';
import { z } from 'zod';
import { parse, fail, audit } from '../http.js';
import { hashSecret, need, publicUser } from '../auth.js';
import { pin, password, id } from '../schemas.js';

/** "Asha Mallappa" -> "Asha M." — enough to find yourself in a list. */
const shortName = (n) => { const [a, ...rest] = n.split(/\s+/); return rest.length ? `${a} ${[...rest.at(-1)][0]}.` : a; };

export function authRoutes({ db, auth, limits }) {
  const r = Router();

  const profile = async (user) => ({
    ...publicUser(user),
    school: user.school_id ? await db.one('SELECT id, name, place FROM schools WHERE id = $1', [user.school_id]) : null,
    class: user.class_id ? await db.one('SELECT id, grade, section FROM classes WHERE id = $1', [user.class_id]) : null,
    rollNo: user.roll_no,
    ...(user.role === 'student' ? { syncToken: auth.syncToken(user) } : {}),
  });

  r.get('/me', async (req, res) => res.json({ user: req.user ? await profile(req.user) : null }));

  r.get('/class/:code', limits.login, async (req, res) => {
    const code = String(req.params.code).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const c = await db.one(
      `SELECT c.id, c.grade, c.section, c.code, s.name AS school FROM classes c JOIN schools s ON s.id = c.school_id WHERE c.code = $1`, [code]);
    if (!c) fail(404, 'no_class');
    const students = await db.query(
      `SELECT id, name, roll_no FROM users WHERE class_id = $1 AND role = 'student' AND active ORDER BY roll_no, name`, [c.id]);
    res.json({ class: c, students: students.map((s) => ({ id: s.id, name: shortName(s.name), rollNo: s.roll_no })) });
  });

  r.post('/student', limits.login, async (req, res) => {
    const b = parse(z.object({ studentId: id, pin }), req.body);
    const user = await db.one(`SELECT * FROM users WHERE id = $1 AND role = 'student'`, [b.studentId]);
    if (!(await auth.check(user, b.pin))) fail(401, 'wrong_pin');
    auth.startSession(res, user);
    res.json({ user: await profile(user) });
  });

  r.post('/staff', limits.login, async (req, res) => {
    const b = parse(z.object({ username: z.string().max(80), password: z.string().max(200) }), req.body);
    const user = await db.one(`SELECT * FROM users WHERE username = $1 AND role <> 'student'`, [b.username.trim().toLowerCase()]);
    if (!(await auth.check(user, b.password))) {
      await audit(db, req, 'login.failed', b.username.slice(0, 40));
      fail(401, 'wrong_password');
    }
    auth.startSession(res, user);
    req.user = user;
    await audit(db, req, 'login', user.username);
    res.json({ user: await profile(user) });
  });

  r.post('/logout', (_req, res) => { auth.endSession(res); res.json({ ok: true }); });

  r.post('/password', limits.login, need('teacher', 'admin'), async (req, res) => {
    const b = parse(z.object({ current: z.string().max(200), next: password }), req.body);
    if (!(await auth.check(req.user, b.current))) fail(401, 'wrong_password');
    if (b.current === b.next) fail(400, 'same_password');
    const user = await db.one(
      `UPDATE users SET secret_hash = $2, must_change = false, token_version = token_version + 1 WHERE id = $1 RETURNING *`,
      [req.user.id, await hashSecret(b.next)]);
    await audit(db, req, 'password.changed', user.username);
    auth.startSession(res, user); // every other device is signed out
    res.json({ user: await profile(user) });
  });

  return r;
}
