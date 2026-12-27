// Every page on a phone, a tablet and a laptop: nothing wider than the screen,
// and no accessibility rule broken that a machine can check.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { makeServer, launch, school, device, windowOf } from '../lib/browser.js';

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const book = '/book/c5-maths-fractions';
const pages = {
  student: ['/', '/grade/5', '/grade/5/maths', book, `${book}/read`, `${book}/photos`, '/books', '/saved', '/progress', '/account'],
  teacher: ['/', '/upload', '/students', '/results', '/grade/9/science', '/account'],
};
let server, browser;
before(async () => { server = await makeServer(4313); browser = await launch(); const s = await school(browser, server.url); await s.context.close(); });
after(async () => { await browser?.close(); await server?.end(); });

for (const [name, width, height, lang, colorScheme] of [['phone', 390, 844, 'en', 'light'], ['phone', 360, 740, 'kn', 'dark'], ['tablet', 820, 1180, 'kn', 'light'], ['laptop', 1366, 768, 'en', 'dark']]) {
  test(`${name} ${width} px, ${lang}, ${colorScheme}`, { timeout: 240000 }, async () => {
    const context = await device(browser, server.url, { viewport: { width, height }, colorScheme, reducedMotion: 'reduce' });
    await context.addInitScript((l) => localStorage.setItem('lang', l), lang);
    const wrong = [];
    const check = async (page, where) => {
      await page.waitForLoadState('networkidle'); await page.waitForTimeout(200);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (extra > 0) wrong.push(`${where}: ${extra} px too wide`);
      await page.evaluate(axe);
      wrong.push(...await page.evaluate(async (w) => (await window.axe.run()).violations.map((v) => `${w}: ${v.id} ${v.nodes[0].html.slice(0, 140)}`), where));
    };
    for (const role of ['student', 'teacher']) {
      const w = await windowOf(context, role);
      await w.page.goto('/'); await w.see('submit'); await check(w.page, 'login');
      await w.at('join').click(); await check(w.page, `join as ${role}`);
      await w.logIn(); await w.see(role === 'student' ? 'admin' : 'my-code');
      for (const path of pages[role]) { await w.page.goto(path); await w.page.locator('main h1').waitFor(); await check(w.page, `${role} ${path}`); }
      wrong.push(...w.errors);
    }
    await context.close();
    assert.deepEqual(wrong, []);
  });
}
