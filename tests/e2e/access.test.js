// Can everybody use it? Automatic checks (axe, WCAG 2.2 A and AA) on every
// screen in both languages, the smallest phones, and the keyboard alone.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeServer, launch, device } from '../lib/browser.js';

const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
let server, browser;
before(async () => { server = await makeServer(4314); browser = await launch(); });
after(async () => { await browser?.close(); await server?.end(); });

async function check(page, name) {
  await page.evaluate(axe);
  const found = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }));
  assert.deepEqual(found.violations.map((v) => `${name}: ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`), []);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 0, `${name}: the page scrolls sideways by ${wide}px`);
}
const PUBLIC = ['/', '/library', '/library?q=zzz', '/chapter/c5-maths-fractions', '/item/c5-maths-fractions-book', '/item/c5-evs-water-video', '/item/c5-maths-fractions-sheet', '/quiz/c5-evs-water-quiz', '/kept', '/sign-in', '/nowhere'];
const settle = (page) => page.waitForFunction(() => document.querySelector('main h1, main .font-display') && !/Opening…|ತೆರೆಯುತ್ತಿದೆ/.test(document.querySelector('main').innerText));

for (const lang of ['kn', 'en']) {
  test(`visitor and student screens, 320px phone, ${lang}`, async () => {
    const d = await device(browser, server.url, { lang, viewport: { width: 320, height: 640 } });
    for (const at of PUBLIC) { await d.page.goto(at); await settle(d.page); await check(d.page, at); }
    await d.page.goto('/item/c5-maths-area-book');
    await d.page.getByRole('button', { name: lang === 'kn' ? 'ಎರಡೂ' : 'Both' }).click();
    await d.page.locator('.term').first().click();
    await check(d.page, 'meaning of a word');
    await d.page.goto('/sign-in');
    await d.page.locator('form input').fill('KERE5A'); await d.page.locator('form button').click();
    await d.page.locator('main li button').first().waitFor(); await check(d.page, 'names');
    await d.page.locator('main li button').nth(1).click(); await check(d.page, 'pictures');
    for (const i of [0, 1, 2, 3]) await d.page.locator('main button.aspect-square').nth(i).click();
    await d.page.locator('.date-stamp').first().waitFor(); await check(d.page, 'desk');
    await d.page.goto('/card'); await settle(d.page); await check(d.page, '/card');
    await d.page.goto('/quiz/c5-evs-water-quiz');
    for (let i = 0; i < 5; i++) { await d.page.locator('form label').first().click(); await d.page.locator('form [type=submit]').click(); if (!i) await check(d.page, 'marked question'); await d.page.locator('form [type=submit]').click(); }
    await d.page.locator('.thump, main section').first().waitFor(); await check(d.page, 'result');
    assert.deepEqual(d.errors, []);
    await d.context.close();
  });

  test(`teacher and office screens, ${lang}`, async () => {
    const d = await device(browser, server.url, { lang, viewport: { width: 390, height: 800 } });
    const { page } = d;
    await page.goto('/sign-in');
    await page.locator('main [role=group] button').nth(1).click();
    await page.locator('input').first().fill('headmaster'); await page.locator('input[type=password]').fill('pustaka-demo');
    await page.locator('form button').click();
    await page.waitForURL('**/admin');
    for (const at of ['/admin', '/admin/people', '/admin/packs', '/admin/log', '/teach', '/teach/work', '/teach/work/note/new', '/teach/work/quiz/new', '/teach/work/file', '/password']) { await page.goto(at); await settle(page); await check(page, at); }
    await page.goto('/admin/people'); await page.locator('main button.btn').first().click(); await check(page, 'add a teacher');
    await page.goto('/teach'); await page.locator('main ul a', { hasText: 'KERE5A' }).click();
    await page.locator('main table').first().waitFor(); await check(page, 'results');
    const tabs = page.locator('main [role=group] button');
    await tabs.nth(1).click(); await check(page, 'students');
    await tabs.nth(2).click(); await check(page, 'set work');
    assert.deepEqual(d.errors, []);
    await d.context.close();
  });
}

test('a quiz can be done with the keyboard alone', async () => {
  const d = await device(browser, server.url);
  const { page } = d;
  await page.goto('/quiz/c5-evs-water-quiz');
  await page.locator('form label').first().waitFor();
  for (let i = 0; i < 5; i++) {
    for (let k = 0; k < 30 && !(await page.evaluate(() => document.activeElement?.type === 'radio')); k++) await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter'); // check
    await page.getByText(/Yes, that is right!|Not quite\./).waitFor();
    for (let k = 0; k < 30 && !(await page.evaluate(() => document.activeElement?.type === 'submit')); k++) await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
  }
  await page.getByRole('button', { name: 'Try again' }).waitFor();
  await d.context.close();
});
