// The promise of the whole project: no internet, and learning goes on.
// "No internet" here means the server process is killed, not simulated.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { makeServer, launch, device } from '../lib/browser.js';
import { slowLine } from '../lib/line.js';
import water from '../../content/chapters/evs5-water.js';
import fractions from '../../content/chapters/maths5-fractions.js';

const answersOf = (c) => c.quiz.map((q) => q.options[q.answer].en);
let server, browser;
before(async () => { server = await makeServer(4311); browser = await launch(); });
after(async () => { await browser?.close(); await server?.end(); });

test('a shared tablet works through a day without the server', async (t) => {
  const d = await device(browser, server.url);
  const { page, button } = d;

  await t.test('sign in and save two chapters while connected', async () => {
    await d.student('Asha M.');
    await page.getByText('Asha Mallappa').waitFor();
    await d.installed();
    for (const id of [water.id, fractions.id]) {
      await page.goto(`/chapter/${id}`);
      await page.getByRole('button', { name: /^Save for offline/ }).click();
      await page.getByText('Everything here is on this device').waitFor({ timeout: 30000 });
    }
    // A second child uses the same tablet, so it knows them both.
    await page.goto('/card'); await button('Sign out').click();
    await d.student('Mary D.');
    await page.getByText('Mary Dsouza').waitFor();
    await page.goto('/card'); await button('Sign out').click();
    await d.student('Asha M.');
    await page.getByText('Asha Mallappa').waitFor();
  });

  await server.off();

  await t.test('the app opens and says there is no internet', async () => {
    await page.goto('/');
    await page.getByText('Asha Mallappa').waitFor();
    await page.getByRole('status').filter({ hasText: 'No internet' }).waitFor();
  });

  await t.test('the book, its glossary and its activity work', async () => {
    await page.goto(`/item/${water.id}-book`);
    await page.getByRole('button', { name: 'water vapour' }).click();
    await page.getByText('Water in the form of a gas.').waitFor();
    await button('Close').click();
    for (let i = 1; i < water.book.pages.length; i++) await button('Next').click();
    await page.getByRole('link', { name: 'Try the quiz' }).waitFor();
  });

  await t.test('the video plays from this device', async () => {
    await page.goto(`/item/${water.id}-video`);
    const v = page.locator('video');
    await v.waitFor();
    assert.match(await v.getAttribute('src'), /^blob:/);
    assert.ok(await v.evaluate((e) => { e.muted = true; return e.play().then(() => new Promise((r) => { e.ontimeupdate = () => e.currentTime > 0.3 && r(true); })); }));
  });

  await t.test('the PDF opens, though its reader was never used before', async () => {
    await page.goto(`/item/${fractions.id}-sheet`);
    await page.getByText('Page 1 of 1').waitFor();
    await page.waitForFunction(() => { const c = document.querySelector('canvas'); return c?.width > 300 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((x, i) => i % 4 === 0 && x < 100); });
  });

  await t.test('a quiz is marked at once and kept', async () => {
    await page.goto(`/quiz/${water.id}-quiz`);
    await d.quiz(answersOf(water), (i) => i !== 3);
    await page.getByLabel(`4 right out of 5`).waitFor();
    await page.getByText('Your score is safe on this device.').waitFor();
    await page.getByText('First quiz').waitFor();
    await page.reload(); // even if the tablet is switched off
    await page.goto('/card');
    await page.getByText('80%').waitFor();
  });

  await t.test('children change places without the server, each with their own work', async () => {
    await button('Sign out').click();
    await d.student('Mary D.', { pin: ['Cow', 'Cow', 'Cow', 'Cow'] });
    await page.getByText('Those are not your pictures.').waitFor();
    await d.student('Mary D.');
    await page.getByText('Mary Dsouza').waitFor();
    await page.goto('/card');
    await page.getByText('No quizzes yet').waitFor();
    await page.goto(`/quiz/${water.id}-quiz`);
    await d.quiz(answersOf(water));
    await page.getByRole('heading', { name: 'Every answer right!' }).waitFor();
  });

  await t.test('a chapter that was not saved says so plainly', async () => {
    await page.goto('/item/c5-maths-area-book');
    await page.getByText('This is not saved on this device').waitFor();
  });

  await t.test('when the server is back, both children\'s work is sent by itself', async () => {
    assert.ok(await d.waiting() >= 2, 'both children have work waiting');
    await server.on();
    await d.sent(); // nobody touches the tablet
    await page.getByRole('status').filter({ hasText: 'No internet' }).waitFor({ state: 'hidden' });

    const desk = await device(browser, server.url, { viewport: { width: 1200, height: 800 } });
    await desk.staff('savitha');
    await desk.page.getByRole('link', { name: /Class 5A/ }).click();
    await desk.button('Students').click();
    const row = (n) => desk.page.getByRole('row', { name: n });
    assert.match(await row('Asha Mallappa').innerText(), /80%/);
    assert.match(await row('Mary Dsouza').innerText(), /100%/);
    assert.deepEqual(desk.errors, []);
    await desk.context.close();
  });
  assert.deepEqual(d.errors, []);
  await d.context.close();
});

test('a child who never used the tablet is told why they cannot sign in', async () => {
  const d = await device(browser, server.url);
  await d.page.goto('/'); await d.installed(); await d.page.getByText('Class 5', { exact: true }).waitFor();
  await server.off();
  await d.page.goto('/sign-in');
  await d.page.getByLabel('Class code').fill('KERE5A');
  await d.button('Next').click();
  await d.page.getByText('Without internet, only children who have signed in on this device before can sign in.').waitFor();
  await server.on();
  await d.context.close();
});

test('a video cut off half way carries on from where it stopped', async () => {
  const line = await slowLine(4315, 4311, { rate: 200_000, delay: 20 });
  const d = await device(browser, 'http://localhost:4315');
  const { page } = d;
  const asked = [];
  page.on('request', (r) => { if (r.url().includes('/api/files/')) asked.push(r.headers().range ?? 'from the start'); });
  await page.goto(`/chapter/${water.id}`); await d.installed();
  await page.getByRole('button', { name: /^Save for offline/ }).click();
  await page.waitForFunction(() => document.querySelector('progress')?.value > 250_000);
  line.cut();
  await new Promise((r) => setTimeout(r, 1500));
  line.mend();
  await page.getByText('Everything here is on this device').waitFor({ timeout: 40000 });
  assert.equal(asked[0], 'from the start');
  assert.match(asked.at(-1), /^bytes=\d{6,}-$/);
  // The joined file is byte for byte the one we published.
  const sum = await page.evaluate(() => new Promise((ok) => { const q = indexedDB.open('pustaka'); q.onsuccess = () => { const g = q.result.transaction('blobs').objectStore('blobs').getAll(); g.onsuccess = async () => ok([...new Uint8Array(await crypto.subtle.digest('SHA-256', await g.result[0].arrayBuffer()))].map((x) => x.toString(16).padStart(2, '0')).join('')); }; }));
  assert.equal(sum, createHash('sha256').update(readFileSync('content/media/water-cycle.mp4')).digest('hex'));
  await d.context.close(); line.close();
});
