import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../../server/config.js';
import { openDb } from '../../server/db.js';
import { makeApp } from '../../server/app.js';
import { makeStorage } from '../../server/storage.js';
import { seedLibrary, seedDemo, DEMO } from '../../server/seed.js';

/** A whole running school: real SQL, real HTTP. Set TEST_DATABASE_URL to use a PostgreSQL server. */
export async function makeWorld({ limit = false, env = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'pustaka-test-'));
  const config = loadConfig({ DATA_DIR: dir, ...env });
  const url = process.env.TEST_DATABASE_URL;
  const db = await openDb(url ? { databaseUrl: await freshDatabase(url) } : { dataDir: null });
  const storage = makeStorage(config);
  await seedLibrary(db, storage);
  await seedDemo(db);
  const server = makeApp({ db, config, limit }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    db, base, config, storage,
    visitor: () => client(base),
    async student(id = 'demo-5a-1') {
      const c = client(base);
      const r = await c.post('/api/auth/student', { studentId: id, pin: DEMO.pin });
      c.user = r.body.user;
      return c;
    },
    async staff(username = DEMO.teacher, password = DEMO.password) {
      const c = client(base);
      const r = await c.post('/api/auth/staff', { username, password });
      c.user = r.body.user;
      return c;
    },
    async close() {
      server.closeAllConnections();
      await new Promise((r) => server.close(r));
      await db.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

async function freshDatabase(url) {
  const { default: pg } = await import('pg');
  const name = `t_${process.pid}_${Math.random().toString(36).slice(2, 8)}`;
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  await c.query(`CREATE DATABASE ${name}`);
  await c.end();
  const u = new URL(url);
  u.pathname = `/${name}`;
  return u.href;
}

function client(base) {
  let cookie = '';
  const send = async (method, path, body, headers = {}) => {
    const form = body instanceof FormData;
    const res = await fetch(base + path, {
      method,
      headers: {
        ...(method === 'GET' ? {} : { 'x-pustaka': '1' }), ...(cookie ? { cookie } : {}),
        ...(body && !form ? { 'content-type': 'application/json' } : {}), ...headers,
      },
      body: body ? (form ? body : JSON.stringify(body)) : undefined,
    });
    for (const c of res.headers.getSetCookie()) cookie = c.split(';')[0].endsWith('=') ? '' : c.split(';')[0];
    const type = res.headers.get('content-type') ?? '';
    return { status: res.status, headers: res.headers, body: type.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer()) };
  };
  return {
    get: (p, h) => send('GET', p, undefined, h), post: (p, b = {}, h) => send('POST', p, b, h),
    put: (p, b) => send('PUT', p, b), patch: (p, b) => send('PATCH', p, b), del: (p) => send('DELETE', p),
    sync(items) { return send('POST', '/api/sync', { items }, { authorization: `Bearer ${this.user.syncToken}` }); },
    get cookie() { return cookie; }, set cookie(v) { cookie = v; },
  };
}
