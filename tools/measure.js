// How long does it take, and how much data, on a poor connection?
//   npm run build && node tools/measure.js
// Every byte passes through a real proxy with a fixed speed and delay, so the
// service worker's downloads are slowed and counted too (browser tools miss them).
// The processor is slowed 4 times, roughly a cheap phone.
import { slowLine } from '../tests/lib/line.js';
import { makeServer, launch, school, device, windowOf } from '../tests/lib/browser.js';

const LINES = [
  { name: 'Slow 3G (400 kbit/s, 400 ms round trip)', rate: 50_000, delay: 200 },
  { name: 'Ordinary 4G (4 Mbit/s, 100 ms round trip)', rate: 500_000, delay: 50 },
];
const quiet = async (line) => { let total = 0, calm = 0; while (calm < 4) { await new Promise((r) => setTimeout(r, 500)); const b = line.taken(); total += b; calm = b ? 0 : calm + 1; } return total; };

const server = await makeServer(4320), browser = await launch();
const people = await school(browser, server.url); await people.context.close();
for (const [i, l] of LINES.entries()) {
  const line = await slowLine(4330 + i, 4320, l);
  const context = await device(browser, `http://localhost:${4330 + i}`, { viewport: { width: 390, height: 844 } });
  const w = await windowOf(context, 'student'), { page } = w;
  page.setDefaultTimeout(120_000);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const rows = [];
  const time = async (what, go, until) => {
    const t = performance.now(); await go(); await until(); const s = (performance.now() - t) / 1000;
    rows.push({ Step: what, Seconds: +s.toFixed(1), 'KB in all': Math.round((await quiet(line)) / 1024) });
  };
  const article = () => page.locator('article').waitFor();
  await time('First visit ever: the login page', () => page.goto('/'), () => w.see('submit'));
  await page.locator('[name=username]').fill('asha'); await page.locator('[name=password]').fill('kite');
  await time('Log in: the shelves appear', () => w.at('submit').click(), () => w.see('admin'));
  await time('Open the app again', () => page.reload(), () => w.see('admin'));
  await time('Open a chapter for the first time', () => page.goto('/book/c5-maths-area/read'), article);
  await time('Open the same chapter again', () => page.reload(), article);
  await page.goto('/book/c5-evs-water');
  await time('Save a book with its video', () => w.at('save-offline').click(), () => w.see('view-offline'));
  console.log(`\n${l.name}`); console.table(rows);
  await context.close(); line.close();
}
await browser.close(); await server.end();
process.exit();
