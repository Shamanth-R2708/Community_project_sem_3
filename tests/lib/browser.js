import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

if (!existsSync('web/dist/index.html')) throw new Error('Run "npm run build" first: these tests use the built app.');

/** A real server process, so that a test can really switch it off. */
export async function makeServer(port, args = ['--demo']) {
  const dir = mkdtempSync(join(tmpdir(), 'pustaka-'));
  let child;
  const url = `http://localhost:${port}`;
  const on = async () => {
    child = spawn(process.execPath, ['server/index.js', ...args], { env: { ...process.env, PORT: String(port), DATA_DIR: dir, ADMIN_USERNAME: 'office', ADMIN_PASSWORD: 'office-password' }, stdio: ['ignore', 'ignore', 'pipe'] });
    let log = '';
    child.stderr.on('data', (d) => { log += d; });
    for (let i = 0; i < 240; i++) {
      if (child.exitCode !== null) throw new Error(`the server stopped:\n${log}`);
      if (await fetch(`${url}/api/health`).then((r) => r.ok, () => false)) return;
      await new Promise((r) => setTimeout(r, 250));
    }
    throw new Error('the server did not start');
  };
  // SIGKILL is a power cut, which is what a school server will actually meet.
  const off = async () => { if (child.exitCode === null && !child.signalCode) { const gone = once(child, 'exit'); child.kill('SIGKILL'); await gone; } };
  await on();
  return { url, on, off, async end() { await off(); rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } };
}

export const launch = () => chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });

export const PIN = ['Mango', 'Fish', 'Kite', 'Drum'];
/** One device: its own storage, its own service worker. Collects page errors. */
export async function device(browser, url, { lang = 'en', ...opts } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, baseURL: url, ...opts });
  await context.addInitScript((l) => { if (!localStorage.getItem('lang')) localStorage.setItem('lang', l); }, lang);
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const button = (name) => page.getByRole('button', { name, exact: true });
  return {
    context, page, errors, button,
    installed: () => page.evaluate(() => navigator.serviceWorker.ready.then(() => true)),
    async student(name, { code = 'KERE5A', pin = PIN } = {}) {
      await page.goto('/sign-in');
      await page.getByRole('button', { name }).or(page.getByLabel('Class code')).first().waitFor();
      if (await page.getByLabel('Class code').isVisible()) { await page.getByLabel('Class code').fill(code); await button('Next').click(); }
      await page.getByRole('button', { name }).click();
      for (const p of pin) await button(p).click();
    },
    /** How much of the children's work on this device has not been sent. */
    waiting: () => page.evaluate(() => new Promise((r) => {
      const q = indexedDB.open('pustaka');
      q.onsuccess = () => { const c = q.result.transaction('outbox').objectStore('outbox').count(); c.onsuccess = () => { q.result.close(); r(c.result); }; };
    })),
    /** Waits until all of it is sent. Asks again from here: waitForFunction takes a promise for a yes. */
    async sent(limit = 30000) {
      for (const end = Date.now() + limit; await this.waiting(); await new Promise((r) => setTimeout(r, 200))) if (Date.now() > end) throw new Error('work is still waiting to be sent');
    },
    async staff(username, password = 'pustaka-demo') {
      await page.goto('/sign-in');
      await button('Teacher or office').click();
      await page.getByLabel('Username').fill(username);
      await page.getByLabel('Password').fill(password);
      await page.locator('form').getByRole('button').click();
    },
    /** Answers the quiz on screen; `right` says which questions to get right. */
    async quiz(answers, right = () => true) {
      for (let i = 0; i < answers.length; i++) {
        const options = page.locator('form label');
        const good = page.locator('form label', { has: page.getByText(answers[i], { exact: true }) });
        if (right(i)) await good.click(); else await options.filter({ hasNotText: answers[i] }).first().click();
        await button('Check my answer').click();
        await button(i + 1 < answers.length ? 'Next question' : 'See how I did').click();
      }
    },
  };
}
