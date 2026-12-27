// The parts of a lesson that a child can touch or hear.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { makeServer, launch, device } from '../lib/browser.js';
import { chapters } from '../../content/index.js';

let server, browser;
before(async () => { server = await makeServer(4316, []); browser = await launch(); });
after(async () => { await browser?.close(); await server?.end(); });

/** Opens the page of a book that holds an activity. */
async function openTry(d, widget) {
  for (const c of chapters) {
    const n = c.book.pages.findIndex((p) => p.blocks.some((b) => b.type === 'try' && b.widget === widget));
    if (n < 0) continue;
    await d.page.goto(`/item/${c.id}-book`);
    for (let i = 0; i < n; i++) await d.button('Next').click();
    return d.page.getByRole('region', { name: 'Try it yourself' });
  }
  throw new Error(`no lesson uses ${widget}`);
}

test('every activity answers when it is touched', async () => {
  const d = await device(browser, server.url);
  const says = async (box, text) => box.locator('[aria-live]').filter({ hasText: text }).waitFor();
  let box = await openTry(d, 'fraction-bar');
  await says(box, '3/8');
  await d.button('Coloured: more').click(); await says(box, '4/8 = 1/2');

  box = await openTry(d, 'area-grid');
  const before = await box.locator('[aria-live]').innerText();
  await d.button('Length: more').click();
  assert.notEqual(await box.locator('[aria-live]').innerText(), before);

  box = await openTry(d, 'ratio-mixer');
  await d.button('Water: less').click(); await says(box, 'Too strong');

  box = await openTry(d, 'number-line');
  await d.button('Move by: less').click(); await says(box, '=');

  box = await openTry(d, 'magnets');
  const first = await box.locator('[aria-live]').innerText();
  await d.button('Turn the left magnet').click();
  assert.notEqual(await box.locator('[aria-live]').innerText(), first);
  assert.deepEqual(d.errors, []);
  await d.context.close();
});

test('read-aloud speaks this page, and hides where there is no voice', async () => {
  const d = await device(browser, server.url);
  // A stand-in for the voices: test machines differ. It notes what would be said.
  await d.context.addInitScript(() => {
    window.said = [];
    const voices = [{ name: 'Test', lang: 'en-IN' }];
    Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => voices, speak: (u) => window.said.push(u.text), cancel() {}, addEventListener() {}, removeEventListener() {} } });
    window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  });
  await d.page.goto('/item/c5-evs-water-book');
  await d.button('Listen').click();
  const said = (await d.page.evaluate(() => window.said)).join(' ');
  assert.match(said, /Where did the puddle go\?/);
  assert.match(said, /as water vapour, which/); // no brackets or stars read out
  await d.page.getByRole('group', { name: 'Reading language' }).getByRole('button', { name: 'ಕನ್ನಡ' }).click();
  assert.equal(await d.page.getByRole('button', { name: /ಕೇಳಿ|Listen/ }).count(), 0);
  await d.context.close();
});
