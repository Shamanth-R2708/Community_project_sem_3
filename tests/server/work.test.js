import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { makeWorld, form, quizOf, PDF } from '../lib/world.js';

const w = await makeWorld();
test.after(() => w.end());
const now = () => new Date().toISOString();

test('work is marked by the server, filed once, and shown to the teacher', async () => {
  const t = await w.teacher();
  const s = await w.student('asha', { by: t });
  const quiz = (await t.post('/teach/quizzes', { bookId: 'c5-evs-water', title: 'Mine', questions: quizOf(4) })).body;
  const item = { kind: 'attempt', id: randomUUID(), quizId: quiz.id, version: 1, answers: { q1: 1, q2: 1, q3: 0 }, at: now() };
  const hand = () => w.as(s.syncToken).post('/sync', { items: [item, { kind: 'reading', id: 'r1', bookId: 'c5-evs-water', page: 3, pages: 3, done: true, at: now() }] });
  const first = (await hand()).body;
  assert.deepEqual(first.results[0], { id: item.id, status: 'saved', correct: 2, total: 4 });
  assert.ok(first.record.stamps.includes('first-quiz'));
  assert.equal((await hand()).body.results[0].status, 'already');

  // Answers to last week's paper are marked against last week's paper.
  await t.put(`/teach/quizzes/${quiz.id}`, { title: 'Mine', questions: quizOf(3).map((q) => ({ ...q, answer: 0 })) });
  const late = (await w.as(s.syncToken).post('/sync', { items: [{ ...item, id: randomUUID(), answers: { q1: 1, q2: 1, q3: 1, q4: 1 } }] })).body;
  assert.deepEqual([late.results[0].correct, late.results[0].total], [4, 4]);

  const { students } = (await t.get('/teach/people')).body;
  assert.deepEqual([students[0].quizzes, students[0].average, students[0].booksDone, students[0].decidedBy], [1, 100, 1, 'Meera Rao']);
  assert.equal((await t.get('/teach/results')).body[0].tries, 2);
});

test('the full reset clears people and uploads, keeps the examples, and tells every window', async () => {
  const t = await w.teacher('john', 'JOHN77');
  const s = await w.student('ravi', { code: 'JOHN77', by: t });
  const book = (await t.post('/teach/books', form({ grade: 1, subject: 'evs', title: 'Mine' }, PDF))).body;
  const before = (await w.anyone.get('/health')).body.epoch;
  const a = await w.listen(t.token), b = await w.listen(s.token);
  await a.next('hello'); await b.next('hello');

  assert.equal((await t.post('/teach/reset', { confirm: 'reset' })).status, 400);
  assert.equal((await t.post('/teach/reset', { confirm: 'RESET' })).status, 200);
  await a.next('reset'); await b.next('reset');

  for (const x of [t, s]) assert.equal((await x.get('/catalog')).status, 401);
  assert.equal((await w.anyone.post('/auth/login', { role: 'teacher', username: 'john', password: 'teacher-pass' })).body.error, 'no_account');
  assert.equal(await w.storage.read(book.fileId), undefined);
  assert.notEqual((await w.anyone.get('/health')).body.epoch, before);

  const fresh = await w.teacher('john', 'JOHN77'); // the old name and code are free again
  const c = (await fresh.get('/catalog')).body;
  assert.equal(c.books.length, 57);
  assert.ok([...c.books, ...c.quizzes, ...c.media].every((x) => x.builtin));
  const clip = c.media.find((m) => m.kind === 'video');
  assert.equal((await fresh.get(`/files/${clip.fileId}`)).status, 200);
  assert.deepEqual((await fresh.get('/teach/people')).body.students, []);
  a.end(); b.end();
});

test('the simulation is a separate school', async () => {
  const make = async () => (await (await fetch(`${w.base}/sim/new`, { method: 'POST' })).json()).id;
  const sim = (id, path, body, token) => fetch(`${w.base}/sim/${id}/api${path}`, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) } });
  const one = await make();
  const users = Number((await w.db.one('SELECT count(*) AS n FROM users')).n);
  const r = await (await sim(one, '/auth/signup', { role: 'teacher', name: 'Demo', username: 'demo', password: 'teacher-pass', code: 'DEMO11' })).json();
  assert.equal(r.user.name, 'Demo');
  assert.equal((await (await sim(one, '/catalog', null, r.token)).json()).books.length, 57);
  assert.equal((await w.as(r.token).get('/catalog')).status, 401); // its key does not open the real school
  assert.equal((await sim(one, '/teach/reset', { confirm: 'RESET' }, r.token)).status, 200);
  assert.equal(Number((await w.db.one('SELECT count(*) AS n FROM users')).n), users);
  await make(); await make(); // the oldest makes room
  assert.equal((await sim(one, '/health')).status, 410);
});
