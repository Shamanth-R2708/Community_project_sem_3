// One school day, start to finish, in two windows of the same browser.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { makeServer, launch, device, windowOf, FILES } from '../lib/browser.js';

let server, browser, teacher, student;
before(async () => {
  server = await makeServer(4310); browser = await launch();
  const context = await device(browser, server.url);
  teacher = await windowOf(context, 'teacher'); student = await windowOf(context, 'student');
});
after(async () => { await browser?.close(); await server?.end(); });

const QUIZ = [['ದಶಮಾಂಶ ಎಂದರೇನು?', 'ಹತ್ತನೇ ಭಾಗ', 'ಅರ್ಧ', 'ಕಾಲು'], ['विद्या किं ददाति?', 'विनयम्', 'धनम्', 'फलम्'], ['पानी का रंग कैसा है?', 'कोई रंग नहीं', 'लाल', 'हरा']];

test('any address opens the login page, in light and in dark', async () => {
  const { page, at } = teacher;
  await page.goto('/grade/5/maths');
  await at('submit').waitFor();
  assert.equal(new URL(page.url()).pathname, '/');
  const theme = () => page.evaluate(() => [document.documentElement.dataset.theme, getComputedStyle(document.body).backgroundColor]);
  const day = await theme();
  await at('theme').click();
  await page.locator('html[data-theme=dark]').waitFor({ state: 'attached' }); await page.waitForTimeout(600); // the colours spread, then settle
  const night = await theme();
  assert.deepEqual([day[0], night[0]], ['light', 'dark']); assert.notEqual(day[1], night[1]);
  await page.reload(); await at('submit').waitFor();
  assert.equal((await theme())[0], 'dark', 'the choice is remembered');
  await at('theme').click();
});

test('someone with no account is told so, not "wrong password"', async () => {
  await teacher.logIn({ username: 'shamanth' });
  await teacher.page.getByText('There is no account').waitFor();
});

test('a teacher joins, a student asks with the code, waits, is approved, and logs in twice', async () => {
  await teacher.join(); await teacher.see('my-code');
  await student.join({ code: 'NOSUCH1' }); await student.page.locator('[aria-invalid=true]').waitFor();
  await student.join(); await student.see('pending');
  await teacher.at('see-requests').click(); await teacher.at('approve').click();
  await student.see('admin');
  assert.match(await student.at('admin').textContent(), /Administrator: MR/);
  for (let i = 0; i < 2; i++) { await student.logOut(); await student.logIn(); await student.see('admin'); }
  await student.logOut(); await student.logIn({ password: 'wrong' });
  await student.page.getByText('but not the password').waitFor();
  await student.logIn(); await student.see('admin');
  await teacher.page.reload(); await student.page.reload();
  await teacher.page.getByText('Asha Gowda').first().waitFor(); await student.see('admin'); // two people, one browser
});

test('classes begin at Class 1, and each has its own subjects', async () => {
  const { page } = student;
  const first = page.locator('a[data-sim^=grade-]').first();
  assert.equal(await first.getAttribute('data-sim'), 'grade-1');
  assert.equal(await page.locator('a[data-sim^=grade-]').count(), 10);
  for (const [grade, count] of [[1, 5], [5, 5], [6, 6], [10, 6]]) {
    await page.goto(`/grade/${grade}`); await student.see('shelf-maths');
    assert.equal(await page.locator('[data-sim^=shelf-]').count(), count, `class ${grade}`);
  }
});

test('a picture is refused as course material, and a PDF appears live for the student', async () => {
  await student.page.goto('/grade/5/maths'); await student.see('book-example');
  await teacher.upload({ title: 'Decimals at the market', file: FILES.image });
  await teacher.page.getByText('Only PDF files can be course material').waitFor();
  await teacher.page.locator('input[type=file]').setInputFiles(FILES.pdf);
  await teacher.see('chosen'); await teacher.at('send').click();
  await student.see('book-new');
  await student.page.getByRole('link', { name: 'Decimals at the market' }).click();
});

test('a quiz with 2 questions is refused; three scripts arrive as they were typed', async () => {
  await teacher.at('add-quiz').click();
  await teacher.page.locator('[name=q3]').waitFor();
  assert.equal(await teacher.page.getByRole('button', { name: /^Remove question/ }).filter({ visible: true }).count(), 0, 'three is the least');
  await teacher.writeQuiz(QUIZ);
  await teacher.at('save-quiz').click();
  await student.see('quiz-new'); // live
  await student.at('quiz-new').click();
  await student.page.getByText(QUIZ[0][0]).waitFor();
  await student.at('next').click(); await student.page.getByText(QUIZ[1][0]).waitFor();
  // both scripts are drawn with the app's own typefaces, not with whatever the computer has
  const drawn = await student.page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.unicodeRange).join(); });
  assert.match(drawn, /U\+C80/i); assert.match(drawn, /U\+900/i);
  await student.at('next').click(); await student.page.getByText(QUIZ[2][0]).waitFor();
  await student.page.getByRole('button', { name: 'Previous' }).click(); await student.page.getByText(QUIZ[1][0]).waitFor();
  await student.page.getByRole('button', { name: 'Previous' }).click();
  await student.takeQuiz(3);
  assert.match(await student.at('score').textContent(), /\/\s*3/);
  await teacher.page.goto('/results'); await teacher.page.getByText('Decimals at the market').first().waitFor();
});

test('a photo and a video appear live, with Previous and Next', async () => {
  await student.page.goto('/grade/5/maths'); await student.at('book-new').click(); await student.at('photos').click();
  await teacher.page.goto('/grade/5/maths'); await teacher.at('book-new').click(); await teacher.at('photos').click(); await teacher.at('add-media').click();
  await teacher.page.locator('dialog input[type=file]').setInputFiles([FILES.video, FILES.image]);
  await teacher.at('send').click();
  await student.at('media-new').nth(1).waitFor();
  await student.at('media-new').first().click();
  const video = student.page.locator('main video'), image = student.page.locator('main img');
  await video.waitFor();
  assert.ok(await video.evaluate(async (v) => { v.muted = true; await v.play(); await new Promise((r) => setTimeout(r, 700)); return v.currentTime > 0.3; }), 'the video plays');
  await student.at('media-next').click(); await image.waitFor();
  await student.at('media-prev').click(); await video.waitFor();
});

test('full reset asks for RESET, then every window is back at the login page', async () => {
  await teacher.page.goto('/'); await teacher.at('reset').click();
  await teacher.at('reset-word').fill('reset it');
  assert.ok(await teacher.at('reset-yes').isDisabled());
  await teacher.at('reset-word').fill('RESET'); await teacher.at('reset-yes').click();
  for (const w of [teacher, student]) { await w.page.getByText('Pustaka was cleared').waitFor(); await w.see('submit'); }
  await student.logIn(); await student.page.getByText('There is no account').waitFor();
  await teacher.join(); await teacher.see('my-code'); // the name is free again
  await teacher.page.goto('/grade/5/maths'); await teacher.see('book-example');
  assert.equal(await teacher.at('book-new').count(), 0);
  assert.deepEqual([...teacher.errors, ...student.errors], []);
});
