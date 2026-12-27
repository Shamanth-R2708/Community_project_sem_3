import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeWorld, form, quizOf, PDF, PNG } from '../lib/world.js';
import { GRADES, subjectsFor } from '../../shared/subjects.js';

const w = await makeWorld();
test.after(() => w.end());
const t = await w.teacher();
const s = await w.student('asha', { by: t });
const catalog = async (who = s, q = '') => (await who.get(`/catalog${q}`)).body;
const MP4 = readFileSync('content/media/fractions.mp4');

test('every subject in every class has a lesson, a five-question quiz and a film', async () => {
  const c = await catalog();
  for (const g of GRADES) for (const sub of subjectsFor(g)) {
    const book = c.books.find((b) => b.grade === g && b.subject === sub);
    assert.ok(book, `${g} ${sub}`);
    const quiz = c.quizzes.find((q) => q.bookId === book.id);
    const full = (await s.get(`/quizzes/${quiz.id}`)).body;
    assert.equal(full.questions.length, 5);
    assert.ok(full.questions.every((q) => q.options.length === 3 && new Set(q.options.map((o) => JSON.stringify(o))).size === 3), `${book.id} has repeated choices`);
    assert.ok(c.media.some((m) => m.bookId === book.id && ['anim', 'video'].includes(m.kind)));
  }
  assert.deepEqual([...new Set(c.books.map((b) => b.grade))].sort((a, b) => a - b), GRADES);
});

test('Kannada and Sanskrit books are in their own script', async () => {
  for (const g of GRADES) {
    const kn = (await s.get(`/books/c${g}-kannada`)).body, sa = (await s.get(`/books/c${g}-sanskrit`)).body;
    assert.match(kn.title, /^[\u0C80-\u0CFF\s,‘’]+$/);
    assert.match(sa.title, /^[\u0900-\u097F\s]+$/);
  }
});

test('course material is PDF only, whatever the file calls itself', async () => {
  const put = (bytes, name, type, over = {}) => t.post('/teach/books', form({ grade: 5, subject: 'maths', title: 'Decimals', ...over }, bytes, name, type));
  assert.deepEqual([(await put(PNG, 'photo.png', 'image/png')).status, (await put(PNG, 'photo.png', 'image/png')).body.error], [415, 'pdf_only']);
  assert.equal((await put(PNG, 'photo.pdf', 'application/pdf')).body.error, 'pdf_only'); // renamed
  assert.equal((await put(MP4, 'a.mp4', 'video/mp4')).body.error, 'pdf_only');
  assert.equal((await put(PDF, 'a.pdf', 'application/pdf', { subject: 'science' })).body.error, 'no_subject'); // Class 5 has EVS
  assert.equal((await put(null)).body.error, 'no_file');
  assert.equal((await put(PDF, 'a.pdf', 'application/pdf', { title: '  ' })).status, 400);
  const ok = await put(PDF, 'a.pdf', 'application/pdf', { title: 'ದಶಮಾಂಶಗಳು' });
  assert.equal(ok.status, 201);
  assert.equal((await catalog()).books.find((b) => b.id === ok.body.id).title, 'ದಶಮಾಂಶಗಳು');
});

test('a book can be uploaded to every subject in every class', async () => {
  for (const g of GRADES) for (const sub of subjectsFor(g)) {
    assert.equal((await t.post('/teach/books', form({ grade: g, subject: sub, title: `T ${g} ${sub}` }, PDF))).status, 201);
  }
});

test('a PDF can be read, replaced and removed, and its file goes too', async () => {
  const made = (await t.post('/teach/books', form({ grade: 1, subject: 'evs', title: 'Rain' }, PDF))).body;
  assert.equal((await w.anyone.get(`/files/${made.fileId}`)).status, 401);
  assert.equal((await w.anyone.get(`/files/${made.fileId}?k=${s.fileKey}`)).status, 200);
  const part = await fetch(`${w.base}/api/files/${made.fileId}?k=${s.fileKey}`, { headers: { range: 'bytes=0-4' } });
  assert.deepEqual([part.status, await part.text()], [206, '%PDF-']);

  const two = Buffer.concat([PDF, Buffer.from('\n%two')]);
  const next = (await t.put(`/teach/books/${made.id}`, form({ title: 'Rain and rivers' }, two))).body;
  assert.equal(next.version, 2);
  assert.notEqual(next.fileId, made.fileId);
  assert.equal((await s.get(`/files/${made.fileId}`)).status, 404);
  assert.deepEqual((await s.get(`/files/${next.fileId}`)).body, two);
  assert.equal((await t.put(`/teach/books/${made.id}`, form({ title: 'x' }, PNG, 'a.pdf'))).body.error, 'pdf_only');

  const { cursor, epoch } = await catalog();
  assert.equal((await t.del(`/teach/books/${made.id}`)).status, 200);
  const change = await catalog(s, `?since=${cursor}&epoch=${epoch}`);
  assert.deepEqual([change.full, change.removed.books], [false, [made.id]]);
  assert.equal((await s.get(`/books/${made.id}`)).status, 404);
  assert.equal(await w.storage.read(next.fileId), undefined);
});

test('a quiz has 3 to 10 questions with exactly 3 choices', async () => {
  const send = (questions) => t.post('/teach/quizzes', { bookId: 'c5-kannada', title: 'Test', questions });
  for (const n of [0, 2, 11]) assert.equal((await send(quizOf(n))).status, 400, `${n} questions`);
  for (const n of [3, 10]) assert.equal((await send(quizOf(n))).status, 201, `${n} questions`);
  assert.equal((await send(quizOf(3, 2))).status, 400);
  assert.equal((await send(quizOf(3, 4))).status, 400);
  assert.equal((await send(quizOf(3).map((q) => ({ ...q, answer: 3 })))).status, 400);
});

test('Kannada, Sanskrit and Hindi come back letter for letter', async () => {
  const qs = quizOf(3);
  const lines = ['ಕ್ಷೇತ್ರಫಲ ಎಂದರೇನು? ಡಿಸೆಂಬರ್‌ನಲ್ಲಿ', 'विद्यायाः महत्त्वं किम् अस्ति? "सत्यम्"', 'पढ़ाई क्यों ज़रूरी है?'];
  lines.forEach((x, i) => { qs[i].text = x; qs[i].options[0] = x; });
  const made = (await t.post('/teach/quizzes', { bookId: 'c5-kannada', title: 'ಪರೀಕ್ಷೆ परीक्षा', questions: qs })).body;
  const back = (await s.get(`/quizzes/${made.id}`)).body;
  assert.equal(back.title, 'ಪರೀಕ್ಷೆ परीक्षा');
  assert.deepEqual(back.questions.map((q) => q.text), lines.map((x) => x.normalize('NFC')));
  const edited = (await t.put(`/teach/quizzes/${made.id}`, { title: 'New', questions: quizOf(4) })).body;
  assert.deepEqual([edited.version, edited.questions], [2, 4]);
  assert.equal((await t.del(`/teach/quizzes/${made.id}`)).status, 200);
  assert.equal((await s.get(`/quizzes/${made.id}`)).status, 404);
});

test('photos and videos go to a book, and nothing else does', async () => {
  const add = (bytes, name, type) => t.post('/teach/media', form({ bookId: 'c2-evs', title: 'Our well' }, bytes, name, type));
  assert.equal((await add(PNG, 'a.png', 'image/png')).body.kind, 'image');
  const v = (await add(MP4, 'a.mp4', 'video/mp4')).body;
  assert.equal(v.kind, 'video');
  assert.equal((await add(PDF, 'a.pdf', 'application/pdf')).body.error, 'media_only');
  assert.equal((await add(Buffer.from('<svg onload="alert(1)"/>'), 'a.svg', 'image/svg+xml')).body.error, 'media_only');
  assert.equal((await add(Buffer.from('\0\0\0\x18ftypheic\0\0\0\0'), 'a.mp4', 'video/mp4')).body.error, 'media_only'); // an iPhone photo
  assert.equal((await t.del(`/teach/media/${v.id}`)).status, 200);
  assert.equal((await s.get(`/files/${v.fileId}`)).status, 404);
});

test('built-in and other teachers\' work cannot be changed', async () => {
  const other = await w.teacher('john', 'JOHN77');
  const mine = (await t.post('/teach/quizzes', { bookId: 'c5-evs-water', title: 'Mine', questions: quizOf(3) })).body;
  assert.equal((await other.del(`/teach/quizzes/${mine.id}`)).body.error, 'not_yours');
  assert.equal((await t.del('/teach/quizzes/c5-evs-water-quiz')).body.error, 'builtin');
  assert.equal((await t.del('/teach/books/c1-english')).body.error, 'builtin');
});

test('open windows hear about every change at once', async () => {
  const line = await w.listen(s.token), desk = await w.listen(t.token);
  await line.next('hello'); await desk.next('hello');
  const book = (await t.post('/teach/books', form({ grade: 5, subject: 'evs', title: 'Live' }, PDF))).body;
  await line.next('catalog');
  const quiz = (await t.post('/teach/quizzes', { bookId: book.id, title: 'Q', questions: quizOf(3) })).body;
  await line.next('catalog');
  await t.post('/teach/media', form({ bookId: book.id, title: 'P' }, PNG, 'a.png')); await line.next('catalog');
  await t.del(`/teach/quizzes/${quiz.id}`); await line.next('catalog');
  await t.del(`/teach/books/${book.id}`); await line.next('catalog');
  assert.ok(!line.got.includes('people')); // that is for teachers

  const pending = await w.student('later'); await desk.next('people');
  const waiting = await w.listen(pending.token); await waiting.next('hello');
  await t.post(`/teach/requests/${pending.user.id}`, { approve: true });
  await waiting.next('me');
  await t.post('/teach/quizzes', { bookId: 'c1-evs', title: 'Q', questions: quizOf(3) });
  await waiting.next('catalog'); // approved now, so included
  assert.equal(await (await w.listen('rubbish')).closed, 4001);
  for (const x of [line, desk, waiting]) x.end();
});
