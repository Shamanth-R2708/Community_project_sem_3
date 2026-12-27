import test from 'node:test';
import assert from 'node:assert/strict';
import { makeWorld } from '../lib/world.js';

const w = await makeWorld();
test.after(() => w.end());
const login = (role, username, password) => w.anyone.post('/auth/login', { role, username, password });

test('sign-in says what is really wrong', async () => {
  const t = await w.teacher();
  assert.equal(t.user.code, 'MEERA5');
  const none = await login('teacher', 'shamanth', 'anything');
  assert.deepEqual([none.status, none.body.error], [404, 'no_account']);
  const wrong = await login('teacher', 'meera', 'nope');
  assert.deepEqual([wrong.status, wrong.body.error, wrong.body.left], [401, 'wrong_password', 4]);
  const role = await login('student', 'meera', 'teacher-pass');
  assert.equal(role.body.error, 'is_teacher');
  // However it is typed, it is the same name.
  assert.equal((await login('teacher', '  MEERA ', 'teacher-pass')).status, 200);
});

test('passwords are hashed and never sent back', async () => {
  const row = await w.db.one(`SELECT secret_hash FROM users WHERE username = 'meera'`);
  assert.match(row.secret_hash, /^\$2[aby]\$10\$/);
  const r = await login('teacher', 'meera', 'teacher-pass');
  assert.doesNotMatch(JSON.stringify(r.body), /secret|hash|\$2/);
});

test('five wrong passwords lock the account for a while', async () => {
  await w.teacher('locky', 'LOCKY1');
  for (let i = 0; i < 4; i++) assert.equal((await login('teacher', 'locky', 'x')).status, 401);
  const fifth = await login('teacher', 'locky', 'x');
  assert.deepEqual([fifth.status, fifth.body.error, fifth.body.minutes], [429, 'locked', 5]);
  assert.equal((await login('teacher', 'locky', 'teacher-pass')).status, 429);
});

test('a student waits, is approved once, and then signs in as often as they like', async () => {
  const other = await w.teacher('john', 'JOHN77', 'John D Souza');
  const s = await w.student('asha');
  assert.equal(s.user.status, 'pending');
  assert.equal((await s.get('/catalog')).body.error, 'not_approved');
  assert.equal((await login('student', 'asha', 'kite')).body.user.status, 'pending');

  // Any teacher sees the request, not only the one whose code was used.
  const { requests } = (await other.get('/teach/people')).body;
  assert.deepEqual(requests.map((r) => [r.name, r.teacher]), [['Asha Gowda', 'Meera Rao']]);
  assert.equal((await other.post(`/teach/requests/${s.user.id}`, { approve: true })).status, 200);
  assert.equal((await other.post(`/teach/requests/${s.user.id}`, { approve: false })).body.error, 'already_decided');

  for (let i = 0; i < 3; i++) {
    const r = await login('student', 'asha', 'kite');
    assert.equal(r.body.user.status, 'active');
    assert.deepEqual(r.body.user.admin, { name: 'John D Souza', initials: 'JDS' }); // who approved, not who was asked
    assert.equal((await w.as(r.body.token).get('/catalog')).status, 200);
  }
  // The next student needs an approval of their own.
  assert.equal((await w.student('ravi')).user.status, 'pending');
});

test('a refused student may ask again', async () => {
  const t = await w.teacher('kavi', 'KAVI22');
  const s = await w.student('imran', { code: 'KAVI22' });
  await t.post(`/teach/requests/${s.user.id}`, { approve: false });
  assert.equal((await login('student', 'imran', 'kite')).body.user.status, 'rejected');
  assert.equal((await s.get('/catalog')).status, 403);
  assert.equal((await s.post('/auth/again', { code: 'NOSUCH' })).body.error, 'no_code');
  assert.equal((await s.post('/auth/again', { code: 'kavi-22' })).body.user.status, 'pending');
});

test('codes and usernames belong to one person', async () => {
  const again = (b) => w.anyone.post('/auth/signup', { role: 'teacher', name: 'X', username: 'newone', password: 'teacher-pass', code: 'NEWONE', ...b });
  assert.equal((await again({ code: 'meera5' })).body.error, 'code_taken');
  assert.equal((await again({ username: 'Meera' })).body.error, 'username_taken');
  assert.equal((await again({ password: 'short' })).body.fields[0].why, 'short8');
  assert.equal((await again({ code: 'a!' })).body.fields[0].why, 'code');
  assert.equal((await w.anyone.post('/auth/signup', { role: 'student', name: 'X', username: 'stu1', password: 'kite', code: 'WRONG9', grade: 1 })).body.error, 'no_code');
  assert.equal((await w.anyone.post('/auth/signup', { role: 'student', name: 'X', username: 'stu1', password: 'kite', code: 'MEERA5', grade: 11 })).status, 400);
  // Names in Kannada work, for people and for signing in.
  const kn = await w.anyone.post('/auth/signup', { role: 'student', name: 'ಆಶಾ ಗೌಡ', username: 'ಆಶಾ', password: 'kite', code: 'MEERA5', grade: 1 });
  assert.equal(kn.body.user.username, 'ಆಶಾ');
});

test('students cannot do a teacher\'s work, whatever the screen shows', async () => {
  const t = await w.teacher('sunil', 'SUNIL1');
  const s = await w.student('neha', { code: 'SUNIL1', by: t });
  for (const [m, p, b] of [['get', '/teach/people'], ['get', '/teach/results'], ['post', '/teach/reset', { confirm: 'RESET' }], ['post', '/teach/quizzes', {}], ['del', '/teach/books/c1-english'], ['post', `/teach/requests/${s.user.id}`, { approve: true }], ['post', '/auth/code', { code: 'HACKED' }]]) {
    assert.equal((await s[m](p, b)).status, 403, p);
    assert.equal((await w.anyone[m](p, b)).status, 401, p);
  }
  // A key for pictures, or for handing in work, opens nothing else.
  assert.equal((await w.as(s.fileKey).get('/catalog')).status, 401);
  assert.equal((await w.as(s.syncToken).get('/auth/me')).status, 401);
});

test('a new password ends every older session', async () => {
  const t = await w.teacher('rekha', 'REKHA1');
  const s = await w.student('divya', { code: 'REKHA1', by: t });
  const { body } = await t.post(`/teach/students/${s.user.id}/password`);
  assert.equal(body.password.length, 8);
  assert.equal((await s.get('/catalog')).status, 401);
  assert.equal((await login('student', 'divya', body.password)).status, 200);
  await t.del(`/teach/students/${s.user.id}`);
  assert.equal((await login('student', 'divya', body.password)).body.error, 'no_account');
});

test('a theme is remembered for each person', async () => {
  const t = await w.teacher('gita', 'GITA11');
  await t.post('/auth/theme', { theme: 'dark' });
  assert.equal((await login('teacher', 'gita', 'teacher-pass')).body.user.theme, 'dark');
  assert.equal((await login('teacher', 'meera', 'teacher-pass')).body.user.theme, null);
});
