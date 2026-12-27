// What a public host needs: an invite for teachers, and files in the database.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { makeWorld } from '../lib/world.js';

const w = await makeWorld({ filesInDb: true, teacherInvite: 'mango-tree' });
test.after(() => w.end());
const join = (more) => w.anyone.post('/auth/signup', { role: 'teacher', name: 'Meera Rao', username: 'meera', password: 'teacher-pass', code: 'MEERA5', ...more });

test('a teacher needs the invite code, a student does not', async () => {
  assert.equal((await w.anyone.get('/health')).body.invite, true);
  for (const more of [{}, { invite: 'wrong' }]) { const r = await join(more); assert.deepEqual([r.status, r.body.error], [403, 'bad_invite']); }
  assert.equal((await join({ invite: ' mango-tree ' })).status, 201);
  assert.equal((await w.anyone.post('/auth/signup', { role: 'student', name: 'Asha', username: 'asha', password: 'kite', code: 'MEERA5', grade: 5 })).status, 201);
});

test('a file kept in the database comes back whole, in parts, and is removed', async () => {
  const t = w.as((await w.anyone.post('/auth/login', { role: 'teacher', username: 'meera', password: 'teacher-pass' })).body.token);
  const bytes = Buffer.concat([Buffer.from('%PDF-1.7\n'), randomBytes(2_500_000)]); // more than two pieces
  const form = new FormData();
  form.set('grade', '5'); form.set('subject', 'maths'); form.set('title', 'Big'); form.set('file', new Blob([bytes]), 'big.pdf');
  const book = (await t.post('/teach/books', form)).body;
  assert.ok((await t.get(`/files/${book.fileId}`)).body.equals(bytes));
  const part = await fetch(`${w.base}/api/files/${book.fileId}`, { headers: { authorization: `Bearer ${t.token}`, range: 'bytes=1048570-2097200' } });
  assert.equal(part.status, 206);
  assert.ok(Buffer.from(await part.arrayBuffer()).equals(bytes.subarray(1048570, 2097201)));
  await t.del(`/teach/books/${book.id}`);
  assert.equal(await w.db.one('SELECT 1 FROM file_bytes WHERE id = $1', [book.fileId]), null);
});
