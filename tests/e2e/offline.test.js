// The server is killed, as in a power cut. Whatever was saved must still open.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { makeServer, launch, school, FILES } from '../lib/browser.js';

let server, browser, teacher, student;
before(async () => { server = await makeServer(4311); browser = await launch(); ({ teacher, student } = await school(browser, server.url)); });
after(async () => { await browser?.close(); await server?.end(); });

test('a saved book, its quiz and its video open with the server off, for student and teacher', async () => {
  await teacher.upload({ title: 'Decimals at the market' }); await teacher.see('chosen'); await teacher.at('send').click();
  await teacher.at('add-quiz').click();
  await teacher.writeQuiz([['1 + 1', '2', '3', '4'], ['2 + 2', '4', '3', '5'], ['3 + 3', '6', '3', '5']]);
  await teacher.at('save-quiz').click();
  await teacher.at('photos').click(); await teacher.at('add-media').click();
  await teacher.page.locator('dialog input[type=file]').setInputFiles(FILES.video); await teacher.at('send').click();
  await teacher.see('media-new');
  for (const w of [student, teacher]) {
    await w.page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await w.page.goto('/grade/5/maths'); await w.at('book-new').click();
    if (w === student) await w.at('save-offline').click(); // both windows are on this device, so the teacher sees it saved too
    await w.see('view-offline');
  }
  await server.off();
  for (const w of [student, teacher]) {
    await w.page.reload(); // from nothing: the app itself must come from the device
    await w.at('view-offline').click(); await w.see('from-device');
    await w.page.locator('main canvas').first().waitFor();
  }
  const { page, at } = student;
  await page.goto('/grade/5/maths'); await at('book-new').click(); await at('photos').click(); await at('media-new').click();
  const video = page.locator('main video'); await video.waitFor();
  assert.ok(await video.evaluate(async (v) => { v.muted = true; await v.play(); await new Promise((r) => setTimeout(r, 700)); return v.currentTime > 0.3; }));
  await page.goto('/grade/5/maths'); await at('book-new').click(); await at('quiz-new').click();
  await student.takeQuiz(3);
});

test('a book that was not saved says so', async () => {
  await student.page.goto('/book/c1-kannada/read');
  await student.page.getByText('This is not saved on this device').waitFor();
});

test('a student can log out and in again without the server', async () => {
  await student.logOut(); await student.logIn(); await student.see('admin');
});

test('work done offline reaches the teacher when the server is back', async () => {
  await server.on();
  await teacher.page.goto('/results');
  await teacher.page.getByText('Decimals at the market').first().waitFor({ timeout: 60000 });
  assert.deepEqual([...teacher.errors, ...student.errors], []);
});
