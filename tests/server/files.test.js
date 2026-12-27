import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync, zipSync, strToU8, strFromU8 } from 'fflate';
import { createServer } from 'node:http';
import { makeWorld } from '../lib/world.js';
import { makeStorage, sniff } from '../../server/storage.js';

let w, other;
before(async () => { w = await makeWorld(); other = await makeWorld(); });
after(async () => { await w.close(); await other.close(); });

const PDF = Buffer.from('%PDF-1.4\n% a tiny file for tests\n%%EOF');
const meta = { chapterId: 'c5-evs-water', title: { en: 'Sheet' }, licence: 'CC BY 4.0' };
const form = (bytes, name, m = meta) => { const f = new FormData(); f.append('meta', JSON.stringify(m)); f.append('file', new Blob([bytes]), name); return f; };

test('uploads are judged by their bytes, not their names', async () => {
  const t = await w.staff();
  assert.equal((await t.post('/api/teach/files', form('<script>alert(1)</script>', 'notes.pdf'))).status, 415);
  assert.equal((await t.post('/api/teach/files', form('MZ\x90\x00', 'video.mp4'))).status, 415);
  const ok = await t.post('/api/teach/files', form(PDF, '../../../evil.exe'));
  assert.equal(ok.status, 201);
  assert.equal(ok.body.kind, 'pdf');
});

test('files obey the same visibility as the item, and support ranges', async () => {
  const t = await w.staff();
  const { body: item } = await t.post('/api/teach/files', form(PDF, 'a.pdf'));
  const url = `/api/files/${item.fileId}`;
  const child = await w.student();
  assert.equal((await child.get(url)).status, 404, 'draft');
  await t.post(`/api/teach/resources/${item.id}/status`, { move: 'publish' });
  const got = await child.get(url);
  assert.deepEqual(got.body, PDF);
  assert.equal(got.headers.get('content-type'), 'application/pdf');
  assert.equal(got.headers.get('x-content-type-options'), 'nosniff');
  assert.equal((await w.visitor().get(url)).status, 404);
  const part = await child.get(url, { range: 'bytes=0-3' });
  assert.deepEqual([part.status, part.body.toString()], [206, '%PDF']);
  assert.equal((await child.get(url, { range: 'bytes=9999-' })).status, 416);
});

test('teachers cannot slip drawings, activities or links to other sites into notes', async () => {
  const t = await w.staff();
  const send = (block) => t.post('/api/teach/notes', { ...meta, body: { pages: [{ title: {}, blocks: [block] }] } });
  assert.equal((await send({ type: 'figure', svg: '<svg onload=alert(1)>', caption: {} })).status, 400);
  assert.equal((await send({ type: 'image', src: 'https://example.com/x.webp', caption: {} })).status, 400);
  assert.equal((await send({ type: 'image', src: 'data:image/svg+xml;base64,AAAA', caption: {} })).status, 400);
});

test('quiz input: the right answer must exist', async () => {
  const t = await w.staff();
  const r = await t.post('/api/teach/quizzes', { ...meta, questions: [{ id: 'q1', text: { en: '?' }, options: [{ en: 'a' }, { en: 'b' }], answer: 2, why: {} }] });
  assert.equal(r.status, 400);
});

const upload = (bytes, trust) => { const f = new FormData(); f.append('file', new Blob([bytes]), 'x.pustaka'); if (trust) f.append('trust', trust); return f; };

test('a content pack travels by USB from one school server to another', async () => {
  const t = await w.staff();
  const { body: ch } = await t.post('/api/teach/chapters', { grade: 3, subject: 'evs', title: { kn: 'ನಮ್ಮ ಊರು' } });
  const { body: sheet } = await t.post('/api/teach/files', form(PDF, 'a.pdf', { ...meta, chapterId: ch.id }));
  const { body: draft } = await t.post('/api/teach/files', form(PDF, 'a.pdf', { ...meta, chapterId: ch.id }));
  await t.post(`/api/teach/resources/${sheet.id}/status`, { move: 'publish' });
  const pack = (await t.post('/api/admin/packs/export', { chapterIds: [ch.id], label: 'Hosakere EVS' })).body;

  const admin = await other.staff('headmaster');
  const first = await admin.post('/api/admin/packs/import', upload(pack));
  assert.deepEqual([first.status, first.body.error], [409, 'unknown_signer']);
  assert.equal((await admin.post('/api/admin/packs/import', upload(pack, 'yes'))).status, 409, 'trust must name the key');
  const done = await admin.post('/api/admin/packs/import', upload(pack, first.body.fingerprint));
  assert.deepEqual(done.body, { added: 1, updated: 0, skipped: 0 });
  assert.equal((await other.visitor().get(`/api/resources/${draft.id}`)).status, 404, 'drafts do not travel');
  const arrived = (await other.visitor().get(`/api/resources/${sheet.id}`)).body;
  assert.deepEqual((await other.visitor().get(`/api/files/${arrived.fileId}`)).body, PDF);
  assert.deepEqual((await admin.post('/api/admin/packs/import', upload(pack))).body, { added: 0, updated: 0, skipped: 1 });

  // The same pack, altered on the way.
  const zip = unzipSync(new Uint8Array(pack));
  const evil = { ...zip, 'manifest.json': strToU8(strFromU8(zip['manifest.json']).replace('Sheet', 'Shoot')) };
  assert.equal((await admin.post('/api/admin/packs/check', upload(zipSync(evil)))).body.error, 'pack_altered');
  const name = Object.keys(zip).find((k) => k.startsWith('files/'));
  const swapped = { ...zip, [name]: strToU8('%PDF-1.4 something else entirely here') };
  assert.equal((await admin.post('/api/admin/packs/check', upload(zipSync(swapped)))).body.error, 'pack_altered');
  assert.equal((await admin.post('/api/admin/packs/check', upload('not a zip'))).body.error, 'pack_unreadable');
});

test('a pack cannot replace a book the school already has from someone else', async () => {
  const admin = await w.staff('headmaster');
  const pack = (await admin.post('/api/admin/packs/export', { chapterIds: ['c5-evs-water'], label: 'copy' })).body;
  const there = await other.staff('headmaster');
  const fp = (await there.post('/api/admin/packs/check', upload(pack))).body.fingerprint;
  const before = (await there.get('/api/resources/c5-evs-water-book')).body;
  const r = await there.post('/api/admin/packs/import', upload(pack, fp));
  assert.equal(r.body.updated, 0);
  assert.deepEqual((await there.get('/api/resources/c5-evs-water-book')).body, before);
});

test('S3-style storage: signed requests, round trip', async () => {
  const kept = new Map();
  const s3 = createServer((req, res) => {
    if (!/^AWS4-HMAC-SHA256 /.test(req.headers.authorization ?? '')) return res.writeHead(403).end();
    if (req.method === 'PUT') {
      const parts = [];
      req.on('data', (d) => parts.push(d)).on('end', () => { kept.set(req.url, Buffer.concat(parts)); res.end(); });
    } else if (kept.has(req.url)) res.end(kept.get(req.url));
    else res.writeHead(404).end();
  }).listen(0);
  await new Promise((r) => s3.once('listening', r));
  const store = makeStorage({ s3: { endpoint: `http://127.0.0.1:${s3.address().port}`, bucket: 'b', accessKeyId: 'k', secretAccessKey: 's', region: 'auto' } });
  await store.put('one', PDF);
  assert.deepEqual(await store.read('one'), PDF);
  await assert.rejects(store.read('two'));
  await assert.rejects(store.put('../up', PDF), /bad file id/);
  s3.close(); s3.closeAllConnections();
});

test('sniff knows its files', () => {
  assert.equal(sniff(PDF), 'application/pdf');
  assert.equal(sniff(Buffer.from('....ftypisom')), 'video/mp4');
  assert.equal(sniff(Buffer.from('RIFF....WEBPVP8 ')), 'image/webp');
  assert.equal(sniff(Buffer.from('GIF89a')), null);
});
