import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { makeWorld } from '../lib/world.js';

let w;
before(async () => { w = await makeWorld(); });
after(() => w.close());

const note = { chapterId: 'c5-evs-water', title: { en: 'Our kere' }, licence: 'CC BY 4.0', body: { pages: [{ title: {}, blocks: [{ type: 'p', text: { en: 'Hello' } }] }] } };

test('the library is open to visitors, the staff rooms are not', async () => {
  const v = w.visitor();
  assert.equal((await v.get('/api/catalog')).body.chapters.length, 8);
  assert.equal((await v.get('/api/resources/c5-evs-water-book')).status, 200);
  for (const p of ['/api/teach/classes', '/api/teach/content', '/api/admin/people', '/api/admin/audit', '/api/admin/review', '/api/admin/packs']) {
    assert.equal((await v.get(p)).status, 401, p);
  }
});

test('role matrix: students and teachers cannot climb', async () => {
  const s = await w.student();
  const t = await w.staff();
  for (const [m, p, b] of [['get', '/api/teach/classes'], ['post', '/api/teach/notes', note], ['get', '/api/admin/people'], ['post', '/api/admin/packs/export', { chapterIds: ['c5-evs-water'], label: 'x' }]]) {
    assert.equal((await s[m](p, b)).status, 403, `student ${p}`);
  }
  for (const [m, p, b] of [['get', '/api/admin/people'], ['get', '/api/admin/audit'], ['post', '/api/admin/staff', { role: 'admin', name: 'X', username: 'xxx' }], ['post', '/api/admin/review/resources/x', { approve: true, version: 1 }], ['post', '/api/admin/packs/import']]) {
    assert.equal((await t[m](p, b)).status, 403, `teacher ${p}`);
  }
});

test('a teacher reaches only the classes they teach', async () => {
  const joseph = await w.staff('joseph');
  assert.equal((await joseph.get('/api/teach/classes/demo-7a')).status, 200);
  assert.equal((await joseph.get('/api/teach/classes/demo-5a')).status, 404);
  assert.equal((await joseph.post('/api/teach/students/demo-5a-1/pin')).status, 404);
  assert.equal((await joseph.patch('/api/teach/students/demo-5a-1', { active: false })).status, 404);
  assert.equal((await joseph.post('/api/teach/classes/demo-5a/students', { names: ['X'] })).status, 404);
  assert.equal((await joseph.del('/api/teach/assignments/demo-task')).status, 404);
});

test('drafts, school-only work and other schools stay apart', async () => {
  const savitha = await w.staff();
  const joseph = await w.staff('joseph');
  const child = await w.student();
  const { body: made } = await savitha.post('/api/teach/notes', note);
  const path = `/api/resources/${made.id}`;
  assert.equal((await savitha.get(path)).status, 200);
  assert.equal((await child.get(path)).status, 404, 'draft hidden from students');
  await savitha.post(`/api/teach/resources/${made.id}/status`, { move: 'publish' });
  assert.equal((await child.get(path)).status, 200);
  assert.equal((await joseph.get(path)).status, 404, 'other school');
  assert.equal((await w.visitor().get(path)).status, 404, 'visitor');
  assert.equal((await joseph.put(`/api/teach/notes/${made.id}`, note)).status, 404);
  const book = await savitha.put('/api/teach/notes/c5-evs-water-book', note);
  assert.equal(book.status, 403, 'a teacher cannot overwrite a built-in book');
});

test('sharing with every school needs an administrator, and edits go back for review', async () => {
  const savitha = await w.staff();
  const joseph = await w.staff('joseph');
  const admin = await w.staff('headmaster');
  const { body: made } = await savitha.post('/api/teach/notes', note);
  const move = (m) => savitha.post(`/api/teach/resources/${made.id}/status`, { move: m });
  assert.equal((await move('share')).status, 409, 'a draft cannot be shared');
  await move('publish'); await move('share');
  assert.equal((await joseph.get(`/api/resources/${made.id}`)).status, 404);
  assert.ok((await admin.get('/api/admin/review')).body.resources.some((r) => r.id === made.id));

  await savitha.put(`/api/teach/notes/${made.id}`, { ...note, title: { en: 'Changed after review began' } });
  const stale = await admin.post(`/api/admin/review/resources/${made.id}`, { approve: true, version: 1 });
  assert.equal(stale.status, 409, 'cannot approve text the reviewer has not seen');
  assert.equal((await admin.post(`/api/admin/review/resources/${made.id}`, { approve: true, version: 2 })).status, 200);
  assert.equal((await joseph.get(`/api/resources/${made.id}`)).status, 200);

  await savitha.put(`/api/teach/notes/${made.id}`, note);
  assert.equal((await joseph.get(`/api/resources/${made.id}`)).status, 404, 'an edited note leaves other schools until approved');
});

test('CSRF: a change without our header is refused', async () => {
  const t = await w.staff();
  const r = await fetch(`${w.base}/api/teach/notes`, { method: 'POST', headers: { cookie: t.cookie, 'content-type': 'application/json' }, body: JSON.stringify(note) });
  assert.equal(r.status, 403);
});

test('the session cookie is HttpOnly and SameSite=Strict', async () => {
  const r = await fetch(`${w.base}/api/auth/staff`, { method: 'POST', headers: { 'x-pustaka': '1', 'content-type': 'application/json' }, body: JSON.stringify({ username: 'savitha', password: 'pustaka-demo' }) });
  assert.match(r.headers.get('set-cookie'), /HttpOnly/);
  assert.match(r.headers.get('set-cookie'), /SameSite=Strict/);
  assert.match(r.headers.get('content-security-policy'), /script-src 'self'/);
});

test('forged, unsigned and wrong-purpose tokens are refused', async () => {
  const c = w.visitor();
  const claims = { sub: 'demo-admin', aud: 'session', v: 0 };
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  for (const token of [jwt.sign(claims, 'guess'), `${b64({ alg: 'none', typ: 'JWT' })}.${b64(claims)}.`]) {
    c.cookie = `pustaka_session=${token}`;
    assert.equal((await c.get('/api/admin/people')).status, 401);
  }
  const child = await w.student();
  c.cookie = `pustaka_session=${child.user.syncToken}`;
  assert.equal((await c.get('/api/auth/me')).body.user, null, 'a sync token cannot open an account');
});

test('five wrong PINs lock one child, not the class', async () => {
  const v = w.visitor();
  const wrong = { studentId: 'demo-6a-1', pin: 'sun-sun-sun-sun' };
  for (let i = 0; i < 5; i++) assert.equal((await v.post('/api/auth/student', wrong)).status, 401);
  assert.equal((await v.post('/api/auth/student', { ...wrong, pin: 'mango-fish-kite-drum' })).status, 429, 'locked even with the right PIN');
  assert.ok((await w.student('demo-6a-2')).user);
});

test('unknown account and wrong password answer the same', async () => {
  const v = w.visitor();
  const a = await v.post('/api/auth/staff', { username: 'nobody', password: 'x' });
  const b = await v.post('/api/auth/staff', { username: 'joseph', password: 'x' });
  assert.deepEqual([a.status, a.body], [b.status, b.body]);
});

test('resetting a PIN signs the old device out and stops its sync token', async () => {
  const child = await w.student('demo-5a-8');
  const t = await w.staff();
  const { body } = await t.post('/api/teach/students/demo-5a-8/pin');
  assert.match(body.pin, /^\w+-\w+-\w+-\w+$/);
  assert.equal((await child.get('/api/auth/me')).body.user, null);
  assert.equal((await child.sync([])).status, 401);
  assert.equal((await w.visitor().post('/api/auth/student', { studentId: 'demo-5a-8', pin: body.pin })).status, 200);
});

test('a new teacher must change the password before doing anything', async () => {
  const admin = await w.staff('headmaster');
  const { body } = await admin.post('/api/admin/staff', { role: 'teacher', name: 'New Teacher', username: 'newbie', schoolId: 'demo-kere' });
  const t = await w.staff('newbie', body.password);
  assert.equal((await t.get('/api/teach/classes')).body.error, 'change_password');
  assert.equal((await t.post('/api/auth/password', { current: body.password, next: 'short' })).status, 400);
  assert.equal((await t.post('/api/auth/password', { current: body.password, next: 'a better one' })).status, 200);
  assert.equal((await t.get('/api/teach/classes')).status, 200);
});

test('if the page believes someone else is signed in, the cookie does not answer', async () => {
  const child = await w.student('demo-5a-1');
  assert.equal((await child.get('/api/auth/me', { 'x-user': 'demo-5a-2' })).body.user, null);
});

test('the audit log cannot be rewritten, even with SQL', async () => {
  await assert.rejects(w.db.query('DELETE FROM audit_log'), /append-only/);
  await assert.rejects(w.db.query(`UPDATE audit_log SET action = 'x'`), /append-only/);
});

test('the login limit bites when switched on', async () => {
  const strict = await makeWorld({ limit: true });
  try {
    const v = strict.visitor();
    let last;
    for (let i = 0; i < 121; i++) last = await v.get('/api/auth/class/NOPE22');
    assert.equal(last.status, 429);
  } finally { await strict.close(); }
});
