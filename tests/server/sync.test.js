import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { makeWorld } from '../lib/world.js';

let w;
before(async () => { w = await makeWorld(); });
after(() => w.close());

const QUIZ = 'c5-maths-fractions-quiz';
const right = { q1: 1, q2: 1, q3: 1, q4: 2, q5: 1 };
const attempt = (over = {}) => ({ kind: 'attempt', id: randomUUID(), quizId: QUIZ, version: 1, answers: right, at: new Date().toISOString(), ...over });

test('the server marks the answers itself; a claimed score is ignored', async () => {
  const s = await w.student('demo-6a-3');
  const r = await s.sync([attempt({ answers: { q1: 0 }, correct: 5, total: 5 })]);
  assert.deepEqual([r.body.results[0].correct, r.body.results[0].total], [0, 5]);
});

test('sending the same work twice files it once', async () => {
  const s = await w.student('demo-6a-4');
  const a = attempt();
  assert.equal((await s.sync([a, a])).body.results.map((x) => x.status).join(), 'saved,already');
  const again = await s.sync([a]);
  assert.equal(again.body.results[0].status, 'already');
  assert.equal(again.body.record.attempts.length, 1);
  assert.ok(again.body.record.stamps.includes('full-marks'));
});

test('two children on one tablet: each token files only that child\'s work', async () => {
  const [a, b] = [await w.student('demo-5a-6'), await w.student('demo-6a-2')];
  await a.sync([attempt()]);
  const forB = await b.sync([]);
  assert.equal(forB.body.record.attempts.length, 0);
});

test('an attempt on last week\'s paper is marked against last week\'s paper', async () => {
  const t = await w.staff();
  const q = (answer) => ({ chapterId: 'c5-evs-water', title: { en: 'Quick check' }, licence: 'CC BY 4.0', questions: [{ id: 'q1', text: { en: '?' }, options: [{ en: 'a' }, { en: 'b' }], answer, why: {} }] });
  const { body: quiz } = await t.post('/api/teach/quizzes', q(0));
  await t.post(`/api/teach/quizzes/${quiz.id}/status`, { move: 'publish' });
  await t.put(`/api/teach/quizzes/${quiz.id}`, q(1));
  const s = await w.student('demo-5a-2');
  const r = await s.sync([attempt({ quizId: quiz.id, version: 1, answers: { q1: 0 } }), attempt({ quizId: quiz.id, version: 2, answers: { q1: 0 } })]);
  assert.deepEqual(r.body.results.map((x) => x.correct), [1, 0]);
});

test('drafts and unknown papers are refused without blocking the rest', async () => {
  const s = await w.student('demo-5a-3');
  const r = await s.sync([attempt({ quizId: 'nope' }), attempt()]);
  assert.deepEqual(r.body.results.map((x) => x.status), ['refused', 'saved']);
});

test('impossible clock times are pulled back to now', async () => {
  const s = await w.student('demo-5a-7');
  const { body } = await s.sync([attempt({ at: '2039-01-01T00:00:00.000Z' })]);
  assert.ok(new Date(body.record.attempts[0].at) <= new Date());
});

test('reading: "finished" never un-finishes, and an old page does not win', async () => {
  const s = await w.student('demo-6a-3');
  const read = (page, done, at) => ({ kind: 'reading', id: 'r', resourceId: 'c6-maths-ratio-book', page, pages: 3, done, at });
  const { body } = await s.sync([read(3, true, '2026-12-20T10:00:00.000Z'), read(1, false, '2026-12-19T10:00:00.000Z')]);
  const row = body.record.reading.find((x) => x.resourceId === 'c6-maths-ratio-book');
  assert.deepEqual([row.page, row.done], [3, true]);
});

test('the catalogue sends only what changed, and says what went away', async () => {
  const t = await w.staff();
  const first = (await t.get('/api/catalog')).body;
  const ask = (since) => t.get(`/api/catalog?since=${since}&scope=${first.scope}`);
  const quiet = (await ask(first.cursor)).body;
  assert.equal(quiet.full, false);
  assert.equal(quiet.resources.length + quiet.quizzes.length + quiet.chapters.length, 0);

  const { body: made } = await t.post('/api/teach/notes', { chapterId: 'c5-evs-water', title: { en: 'N' }, licence: 'CC0', body: { pages: [{ title: {}, blocks: [{ type: 'p', text: { en: 'x' } }] }] } });
  await t.post(`/api/teach/resources/${made.id}/status`, { move: 'publish' });
  const plus = (await ask(quiet.cursor)).body;
  assert.deepEqual(plus.resources.map((r) => r.id), [made.id]);
  await t.post(`/api/teach/resources/${made.id}/status`, { move: 'unpublish' });
  assert.deepEqual((await ask(plus.cursor)).body.removed.resources, [made.id]);
  assert.equal((await w.visitor().get(`/api/catalog?since=${plus.cursor}&scope=${first.scope}`)).body.full, true, 'a changed viewer starts afresh');
});

test('class results point at the question most children missed', async () => {
  const fresh = await makeWorld();
  try {
    const t = await fresh.staff();
    const { body } = await t.get('/api/teach/classes/demo-5a');
    const quiz = body.quizzes.find((q) => q.id === QUIZ);
    const worst = [...quiz.questions].sort((a, b) => b.wrong - a.wrong)[0];
    assert.equal(worst.id, 'q3');
    assert.equal(worst.commonSlip.option.en, '1/8', 'the classic mistake: 8 is bigger, so 1/8 must be');
    assert.equal(quiz.takers, 6);
    assert.equal(body.students.find((s) => s.id === 'demo-5a-1').average, null);
  } finally { await fresh.close(); }
});
