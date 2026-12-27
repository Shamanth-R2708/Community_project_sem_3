// One class period: 40 children open the library, sign in, and hand in a quiz
// at the same moment.   npm run build && node tools/crowd.js
import { makeServer } from '../tests/lib/browser.js';
import { randomUUID } from 'node:crypto';
import evs from '../content/chapters/evs5-water.js';

const N = 40;
const server = await makeServer(4340);
const { students } = await fetch(`${server.url}/api/auth/class/KERE5A`).then((r) => r.json());
const all = async (what, job) => {
  const t = performance.now();
  const each = await Promise.all(Array.from({ length: N }, async (_, i) => { const s = performance.now(); const r = await job(i); return [performance.now() - s, r]; }));
  const ms = each.map((x) => x[0]).sort((a, b) => a - b);
  console.log(`${what.padEnd(34)} middle ${Math.round(ms[N / 2])} ms   slowest ${Math.round(ms.at(-1))} ms   all done in ${Math.round(performance.now() - t)} ms`);
  return each.map((x) => x[1]);
};
const ok = async (r) => { if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return r.json(); };
await all('Open the catalogue', () => fetch(`${server.url}/api/catalog?since=0&scope=`).then(ok));
const who = await all('Sign in with pictures', (i) => fetch(`${server.url}/api/auth/student`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-pustaka': '1' }, body: JSON.stringify({ studentId: students[i % students.length].id, pin: 'mango-fish-kite-drum' }) }).then(ok));
const answers = Object.fromEntries(evs.quiz.map((q) => [q.id, q.answer]));
await all('Hand in a quiz', (i) => fetch(`${server.url}/api/sync`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-pustaka': '1', authorization: `Bearer ${who[i].user.syncToken}` }, body: JSON.stringify({ items: [{ kind: 'attempt', id: randomUUID(), quizId: `${evs.id}-quiz`, version: 1, answers, at: new Date().toISOString() }] }) }).then(ok));
await server.end();
