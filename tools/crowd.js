// One class period: 40 children log in, open the library and hand in a quiz at
// the same moment, while each keeps a live line open.
//   npm run build && node tools/crowd.js
import { randomUUID } from 'node:crypto';
import { WebSocket } from 'ws';
import { makeServer } from '../tests/lib/browser.js';

const N = 40, server = await makeServer(4340);
const api = async (path, body, token) => {
  const r = await fetch(`${server.url}/api${path}`, { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) });
  if (!r.ok) throw new Error(`${path} ${r.status} ${await r.text()}`);
  return r.json();
};
const all = async (what, job) => {
  const t = performance.now();
  const each = await Promise.all(Array.from({ length: N }, async (_, i) => { const s = performance.now(); const r = await job(i); return [performance.now() - s, r]; }));
  const ms = each.map((x) => x[0]).sort((a, b) => a - b);
  console.log(`${what.padEnd(26)} middle ${Math.round(ms[N / 2])} ms   slowest ${Math.round(ms.at(-1))} ms   all done in ${Math.round(performance.now() - t)} ms`);
  return each.map((x) => x[1]);
};
const teacher = await api('/auth/signup', { role: 'teacher', name: 'Meera Rao', username: 'meera', password: 'teacher-pass', code: 'MEERA5' });
const join = await all('Ask for an account', (i) => api('/auth/signup', { role: 'student', name: `Student ${i + 1}`, username: `student${i + 1}`, password: 'kite', code: 'MEERA5', grade: 5 }));
await all('Approve them', (i) => api(`/teach/requests/${join[i].user.id}`, { approve: true }, teacher.token));
const who = await all('Log in', (i) => api('/auth/login', { role: 'student', username: `student${i + 1}`, password: 'kite' }));
const books = await all('Open the library', (i) => api('/catalog?since=0', null, who[i].token));
const lines = await all('Open a live line', (i) => new Promise((ok, no) => { const ws = new WebSocket(`${server.url.replace('http', 'ws')}/api/live`); ws.on('error', no); ws.on('open', () => { ws.send(JSON.stringify({ token: who[i].token })); }); ws.once('message', () => ok(ws)); }));
const quiz = await api(`/quizzes/${books[0].quizzes.find((q) => q.bookId === 'c5-maths-fractions').id}`, null, who[0].token);
const heard = lines.map((ws) => new Promise((ok) => { ws.on('message', (m) => JSON.parse(m).type === 'catalog' && ok(performance.now())); }));
await all('Hand in a quiz', (i) => api('/sync', { items: [{ kind: 'attempt', id: randomUUID(), quizId: quiz.id, version: quiz.version, answers: Object.fromEntries(quiz.questions.map((q) => [q.id, 0])), at: new Date().toISOString() }] }, who[i].syncToken));
const t = performance.now();
await api('/teach/quizzes', { bookId: 'c5-maths-fractions', title: 'One more', questions: [1, 2, 3].map((n) => ({ id: `q${n}`, text: `${n} + 1`, options: ['2', '3', '4'], answer: 0 })) }, teacher.token);
console.log(`A new quiz reached all ${N} screens in ${Math.round(Math.max(...await Promise.all(heard)) - t)} ms`);
lines.forEach((ws) => ws.close());
await server.end();
