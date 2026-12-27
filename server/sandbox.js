import express from 'express';
import { randomBytes } from 'node:crypto';
import { openDb } from './db.js';
import { memoryStorage } from './storage.js';
import { seedLibrary } from './seed.js';
import { fail } from './http.js';
import { mediaPath } from '../content/index.js';

// The guided simulation is the real app, run against a database that exists
// only in this process's memory. It cannot reach the school's data, because it
// is never given a way to.
const MOST = 2;              // each costs memory, and anyone may start one
const IDLE = 20 * 60_000;
const SAMPLES = { 'worksheet.pdf': 'application/pdf', 'fractions.mp4': 'video/mp4' };

export function makeSandboxes({ makeApi }) {
  const open = new Map();
  let making = Promise.resolve();
  let snapshot = null; // a seeded, empty school, so that Restart is quick

  const end = async (id) => { const s = open.get(id); if (!s) return; open.delete(id); s.live.close(); await s.db.close().catch(() => {}); };
  async function make() {
    while (open.size >= MOST) await end([...open].sort((a, b) => a[1].used - b[1].used)[0][0]);
    const db = await openDb({ memory: true, snapshot: snapshot?.db });
    const storage = memoryStorage();
    if (snapshot) for (const [id, bytes] of snapshot.files) await storage.put(id, bytes);
    else {
      const files = [];
      await seedLibrary(db, { ...storage, put: (id, bytes) => { files.push([id, bytes]); return storage.put(id, bytes); } });
      snapshot = { db: await db.dump(), files };
    }
    const id = randomBytes(12).toString('hex');
    const { api, live } = makeApi({ db, storage, limit: false, config: { jwtSecret: randomBytes(48).toString('base64url') } });
    open.set(id, { api, live, db, used: Date.now() });
    return id;
  }
  const tidy = setInterval(() => { for (const [id, s] of open) if (Date.now() - s.used > IDLE) end(id); }, 60_000);
  tidy.unref();

  const routes = express.Router();
  routes.post('/new', async (_req, res) => {
    const mine = making.then(make); // one at a time
    making = mine.catch(() => {});
    res.status(201).json({ id: await mine });
  });
  routes.get('/sample/:name', (req, res) => {
    if (!Object.hasOwn(SAMPLES, req.params.name)) fail(404, 'not_found');
    res.type(SAMPLES[req.params.name]).sendFile(mediaPath(req.params.name === 'worksheet.pdf' ? 'fractions-worksheet.pdf' : req.params.name));
  });
  routes.use('/:id/api', (req, res, next) => {
    const s = open.get(req.params.id);
    if (!s) return res.status(410).json({ error: 'sim_over' });
    s.used = Date.now();
    s.api(req, res, next);
  });
  return {
    routes,
    liveFor: (path) => open.get(/^\/sim\/([0-9a-f]+)\/api\/live$/.exec(path)?.[1])?.live,
    async close() { clearInterval(tidy); for (const id of [...open.keys()]) await end(id); },
  };
}
