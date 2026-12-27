// Takes the pictures in docs/screenshots from the real app with the demo school.
//   npm run build && node tools/screenshots.js
import { makeServer, launch, device } from '../tests/lib/browser.js';
import water from '../content/chapters/evs5-water.js';

const server = await makeServer(4350), browser = await launch();
const shot = async (page, name) => { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(350); await page.screenshot({ path: `docs/screenshots/${name}.png` }); console.log(name); };
const PC = { viewport: { width: 1200, height: 780 } }, PHONE = { viewport: { width: 390, height: 800 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true };

const v = await device(browser, server.url, { ...PC, lang: 'kn' });
await v.page.goto('/'); await v.page.locator('.book-cover').first().waitFor(); await shot(v.page, '01-home-kannada');
await v.page.goto('/library'); await v.page.locator('.book-cover').first().waitFor(); await shot(v.page, '02-library');

const e = await device(browser, server.url, PC);
await e.page.goto('/item/c5-maths-fractions-book'); await e.button('Both').click(); await e.button('Next').click(); await shot(e.page, '03-reader-both-languages');
await e.page.locator('.term').first().click(); await shot(e.page, '04-word-meaning');
await e.page.goto('/item/c5-evs-water-video'); await e.page.locator('video').evaluate((x) => { x.currentTime = 26; return new Promise((r) => { x.onseeked = r; }); }); await shot(e.page, '05-video');

const s = await device(browser, server.url, { ...PHONE, lang: 'kn' });
await s.page.goto('/sign-in'); await s.page.locator('form input').fill('KERE5A'); await s.page.locator('form button').click();
await s.page.locator('main li button').first().waitFor(); await shot(s.page, '06-names');
await s.page.locator('main li button').nth(2).click(); await shot(s.page, '07-picture-pin');
for (const i of [0, 1, 2, 3]) await s.page.locator('main button.aspect-square').nth(i).click();
await s.page.locator('.date-stamp').first().waitFor(); await shot(s.page, '08-student-home');
await s.page.goto('/chapter/c5-evs-water'); await s.installed();
await s.page.locator('.btn-go').click(); await s.page.locator('.text-leaf').first().waitFor(); await s.page.waitForTimeout(5200); await shot(s.page, '09-chapter-saved');
await server.off();
await s.page.goto('/quiz/c5-evs-water-quiz');
for (const [i, q] of water.quiz.entries()) {
  await s.page.locator('form label', { has: s.page.getByText(q.options[i === 1 ? 0 : q.answer].kn, { exact: true }) }).click();
  await s.page.locator('form [type=submit]').click(); if (i === 1) await shot(s.page, '10-quiz-offline');
  await s.page.locator('form [type=submit]').click();
}
await s.page.locator('.text-6xl').waitFor(); await shot(s.page, '11-result-offline');
await s.page.goto('/kept'); await s.page.locator('main li').first().waitFor(); await shot(s.page, '12-saved-offline');
await server.on();
await s.page.goto('/card'); await s.sent(); await s.page.getByText('ಮುದ್ರೆಗಳು').waitFor(); await shot(s.page, '13-card-and-stamps');

const t = await device(browser, server.url, PC);
await t.staff('savitha'); await t.page.getByRole('link', { name: /Class 5A/ }).click(); await t.page.locator('details').first().waitFor(); await shot(t.page, '14-teacher-results');
await t.button('Students').click(); await shot(t.page, '15-teacher-students');
await t.button('Add students').click(); await t.page.getByLabel('Names').fill('Nagaveni Hosamani\nImran Sheikh\nSwathi Rao\nPrakash Naik'); await t.button('Add 4 students').click(); await t.page.locator('.pin-slip').first().waitFor(); await shot(t.page, '16-picture-slips');
await t.page.goto('/teach/work/quiz/new'); await t.page.getByLabel('Title, English').fill('Wells and rain'); await t.page.getByLabel('Title, ಕನ್ನಡ').fill('ಬಾವಿ ಮತ್ತು ಮಳೆ'); await t.page.getByLabel('Chapter').selectOption('c5-evs-water');
await t.page.getByLabel('Question, ಕನ್ನಡ').fill('ಬಾವಿಯ ನೀರು ಎಲ್ಲಿಂದ ಬರುತ್ತದೆ?'); await t.page.getByLabel('Question, English').fill('Where does well water come from?');
await t.page.getByLabel('Choice 1, ಕನ್ನಡ').fill('ನೆಲದೊಳಗೆ ಇಳಿದ ಮಳೆಯಿಂದ'); await t.page.getByLabel('Choice 1, English').fill('From rain that soaks into the ground');
await t.page.getByLabel('Choice 2, ಕನ್ನಡ').fill('ಮೋಡದಿಂದ ನೇರವಾಗಿ'); await t.page.getByLabel('Choice 2, English').fill('Straight from the clouds');
await t.page.evaluate(() => { document.activeElement.blur(); scrollTo(0, 330); }); await shot(t.page, '17-quiz-editor');
await t.button('Save').click(); await t.button('Publish in my school').click(); await t.button('Share with all schools').click(); await t.page.getByText(/Waiting for the office/).waitFor();

const a = await device(browser, server.url, PC);
await a.staff('headmaster'); await a.button('Read it').click(); await a.button('Share with all schools').waitFor(); await shot(a.page, '18-office-review');
await a.page.getByRole('link', { name: 'People' }).click(); await a.page.locator('section').first().waitFor(); await shot(a.page, '19-office-people');
await a.page.getByRole('link', { name: 'USB packs' }).click(); await a.page.locator('.font-mono').first().waitFor(); await shot(a.page, '20-usb-packs');
await a.page.getByRole('link', { name: 'Record' }).click(); await a.page.locator('table').waitFor(); await shot(a.page, '21-office-record');
await browser.close(); await server.end();
