// A complete server on a database that lives only in memory.
import { createServer } from 'node:http';
import { WebSocket } from 'ws';
import { openDb } from '../../server/db.js';
import { seedLibrary } from '../../server/seed.js';
import { memoryStorage, dbStorage } from '../../server/storage.js';
import { makeApp } from '../../server/app.js';

let shot;
export async function makeWorld({ filesInDb, ...more } = {}) {
  let storage = memoryStorage();
  const db = await openDb(process.env.TEST_DATABASE_URL ? { databaseUrl: process.env.TEST_DATABASE_URL } : { memory: true, snapshot: shot?.db });
  if (shot) for (const [id, b] of shot.files) await storage.put(id, b);
  else {
    const files = [];
    await seedLibrary(db, { ...storage, put: (id, b) => { files.push([id, b]); return storage.put(id, b); } });
    if (db.dump) shot = { db: await db.dump(), files };
  }
  if (filesInDb) storage = dbStorage(db);
  const config = { jwtSecret: 'a secret for tests only', trustProxy: false, ...more };
  const { app, upgrade, close } = makeApp({ db, config, storage, limit: false });
  const server = createServer(app).on('upgrade', upgrade);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;

  const call = async (method, path, body, token) => {
    const form = body instanceof FormData;
    const res = await fetch(`${base}/api${path}`, {
      method, body: form ? body : body && JSON.stringify(body),
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body && !form ? { 'content-type': 'application/json' } : {}) },
    });
    const json = res.headers.get('content-type')?.includes('json');
    return { status: res.status, headers: res.headers, body: json ? await res.json() : Buffer.from(await res.arrayBuffer()) };
  };
  const as = (token) => ({
    token, get: (p) => call('GET', p, null, token), post: (p, b = {}) => call('POST', p, b, token),
    put: (p, b) => call('PUT', p, b, token), del: (p) => call('DELETE', p, null, token),
  });
  const world = {
    db, base, storage, anyone: as(null), as,
    async teacher(username = 'meera', code = 'MEERA5', name = 'Meera Rao') {
      const r = await world.anyone.post('/auth/signup', { role: 'teacher', name, username, password: 'teacher-pass', code });
      if (r.status !== 201) throw new Error(JSON.stringify(r.body));
      return { ...as(r.body.token), user: r.body.user, fileKey: r.body.fileKey };
    },
    async student(username = 'asha', { code = 'MEERA5', name = 'Asha Gowda', grade = 5, by } = {}) {
      const r = await world.anyone.post('/auth/signup', { role: 'student', name, username, password: 'kite', code, grade });
      if (r.status !== 201) throw new Error(JSON.stringify(r.body));
      if (!by) return { ...as(r.body.token), user: r.body.user };
      await by.post(`/teach/requests/${r.body.user.id}`, { approve: true });
      const me = await as(r.body.token).get('/auth/me');
      return { ...as(me.body.token), user: me.body.user, syncToken: me.body.syncToken, fileKey: me.body.fileKey };
    },
    /** Listens on the live line; `next(type)` waits for that message. */
    async listen(token, path = '/api/live') {
      const ws = new WebSocket(base.replace('http', 'ws') + path);
      const got = [], waiting = new Set();
      ws.on('message', (m) => { const { type } = JSON.parse(m); got.push(type); waiting.forEach((w) => w()); });
      const closed = new Promise((r) => ws.on('close', (code) => r(code)));
      await new Promise((ok, no) => { ws.on('open', ok); ws.on('error', no); });
      ws.send(JSON.stringify({ token }));
      const next = (type, ms = 2000) => new Promise((ok, no) => {
        const late = setTimeout(() => no(new Error(`no "${type}" came; got ${got}`)), ms);
        const look = () => { const i = got.indexOf(type); if (i >= 0) { got.splice(i, 1); waiting.delete(look); clearTimeout(late); ok(); } };
        waiting.add(look); look();
      });
      return { next, got, closed, end: () => ws.close() };
    },
    async end() { await close(); server.closeAllConnections(); await new Promise((r) => server.close(r)); await db.close(); },
  };
  return world;
}

const file = (bytes, name, type) => new File([bytes], name, { type });
export const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF');
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
export function form(fields, bytes, name = 'file.pdf', type = 'application/pdf') {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, String(v));
  if (bytes) f.set('file', file(bytes, name, type));
  return f;
}
export const quizOf = (n, options = 3) => Array.from({ length: n }, (_, i) => ({ id: `q${i + 1}`, text: `Question ${i + 1}`, options: Array.from({ length: options }, (_, j) => `Choice ${j + 1}`), answer: 1 }));
