import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

if (!existsSync(join(process.env.WEB_DIST || 'web/dist', 'index.html'))) throw new Error('Run "npm run build" first: these tests use the built app.');
export const FILES = { pdf: 'content/media/fractions-worksheet.pdf', video: 'content/media/fractions.mp4', image: 'web/public/icon-512.png' };

/** A real server process, so that a test can really switch it off. */
export async function makeServer(port) {
  const dir = mkdtempSync(join(tmpdir(), 'pustaka-'));
  const url = `http://localhost:${port}`;
  let child;
  const on = async () => {
    if (child && child.exitCode === null && !child.signalCode) return;
    child = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: String(port), DATA_DIR: dir }, stdio: ['ignore', 'ignore', 'pipe'] });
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
export const device = (browser, url, opts = {}) => browser.newContext({ viewport: { width: 1366, height: 768 }, colorScheme: 'light', baseURL: url, ...opts });

const people = {
  teacher: { name: 'Meera Rao', username: 'meera', password: 'teacher-pass', code: 'MEERA5' },
  student: { name: 'Asha Gowda', username: 'asha', password: 'kite', code: 'meera5', grade: '5' },
};
/** One window of a browser: a teacher or a student sits at it. */
export async function windowOf(context, role) {
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const at = (name) => page.locator(`[data-sim=${name}]`);
  const me = people[role];
  return {
    page, errors, at, me,
    see: (name) => at(name).first().waitFor(),
    async join(more = {}) {
      const p = { ...me, ...more };
      await page.goto('/');
      await at(`role-${role}`).click(); await at('join').click();
      for (const k of ['name', 'username', 'password', 'code']) await page.locator(`[name=${k}]`).fill(p[k]);
      if (p.grade) await page.locator('[name=grade]').selectOption(p.grade);
      await at('submit').click();
    },
    async logIn(more = {}) {
      const p = { ...me, ...more };
      await page.goto('/');
      await at(`role-${role}`).click();
      await page.locator('[name=username]').fill(p.username); await page.locator('[name=password]').fill(p.password);
      await at('submit').click();
    },
    async logOut() { await page.goto('/account'); await page.getByRole('button', { name: 'Log out' }).click(); await at('submit').waitFor(); },
    async upload({ grade = '5', subject = 'maths', title, file = FILES.pdf }) {
      await page.goto('/upload');
      await page.locator('[name=grade]').selectOption(grade); await page.locator('[name=subject]').selectOption(subject);
      await page.getByLabel('Document name').fill(title);
      await page.locator('input[type=file]').setInputFiles(file);
    },
    async writeQuiz(questions) {
      for (const [i, [ask, ...choices]] of questions.entries()) {
        await page.locator(`[name=q${i + 1}]`).fill(ask);
        for (const j of [0, 1, 2]) await page.locator(`[name=q${i + 1}${'abc'[j]}]`).fill(choices[j]);
        await page.locator('li').filter({ has: page.locator(`[name=q${i + 1}]`) }).getByRole('radio').first().check();
      }
    },
    /** Chooses the same row for every question, then finishes. */
    async takeQuiz(count) {
      for (let i = 0; i < count; i++) { await at('option-0').click(); if (i < count - 1) await at('next').click(); }
      await at('finish').click(); await at('score').waitFor();
    },
  };
}
/** Meera has joined, and Asha is approved: where most tests begin. */
export async function school(browser, url, opts) {
  const context = await device(browser, url, opts);
  const teacher = await windowOf(context, 'teacher'), student = await windowOf(context, 'student');
  await teacher.join(); await teacher.see('my-code');
  await student.join(); await student.see('pending');
  await teacher.page.goto('/students'); await teacher.at('approve').click();
  await student.see('admin');
  return { context, teacher, student };
}
