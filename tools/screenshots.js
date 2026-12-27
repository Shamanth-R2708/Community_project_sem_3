// Takes the pictures in docs/screenshots from the real app.
//   npm run build && node tools/screenshots.js
import { mkdirSync, rmSync } from 'node:fs';
import { makeServer, launch, school, FILES } from '../tests/lib/browser.js';

const OUT = 'docs/screenshots';
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const server = await makeServer(4350), browser = await launch();
let n = 0;
const shot = async (page, name) => { await page.bringToFront(); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(900); await page.screenshot({ path: `${OUT}/${String(++n).padStart(2, '0')}-${name}.png` }); };

const front = await browser.newPage({ viewport: { width: 1366, height: 768 }, colorScheme: 'light' });
await front.goto(server.url); await shot(front, 'login-light');
await front.locator('[data-sim=theme]').click(); await shot(front, 'login-dark');
await front.close();

const { context, teacher, student } = await school(browser, server.url);
await teacher.page.goto('/'); await shot(teacher.page, 'teacher-home');
await shot(student.page, 'student-home');
await student.page.goto('/grade/5'); await shot(student.page, 'class-5-shelves');
await student.page.goto('/grade/5/maths');
await teacher.upload({ title: 'Decimals at the market', file: FILES.image }); await shot(teacher.page, 'picture-refused');
await teacher.page.locator('input[type=file]').setInputFiles(FILES.pdf); await teacher.see('chosen'); await teacher.at('send').click();
await student.see('book-new'); await shot(student.page, 'new-book-arrives-live');
await teacher.at('add-quiz').click();
await teacher.writeQuiz([['ದಶಮಾಂಶ ಎಂದರೇನು?', 'ಹತ್ತನೇ ಭಾಗ', 'ಅರ್ಧ', 'ಕಾಲು'], ['विद्या किं ददाति?', 'विनयम्', 'धनम्', 'फलम्'], ['Ten rupees and fifty paise is', '₹10.50', '₹10.05', '₹105']]);
await shot(teacher.page, 'quiz-editor'); await teacher.at('save-quiz').click();
await teacher.at('photos').click(); await teacher.at('add-media').click();
await teacher.page.locator('dialog input[type=file]').setInputFiles([FILES.video, FILES.image]); await teacher.at('send').click(); await teacher.see('media-new'); await shot(teacher.page, 'photos-and-videos');
await student.at('book-new').click(); await student.at('save-offline').click(); await student.see('view-offline'); await shot(student.page, 'saved-book');
await student.at('quiz-new').click(); await student.takeQuiz(3); await shot(student.page, 'quiz-score');
await teacher.page.goto('/results'); await teacher.page.getByText('Decimals at the market').first().waitFor(); await shot(teacher.page, 'results');
await student.page.goto('/book/c3-sanskrit/read'); await student.page.locator('article').waitFor(); await shot(student.page, 'sanskrit-chapter');
await student.page.goto('/book/c1-kannada/photos'); await student.at('media-anim').click(); await student.at('film-play').click(); await student.page.waitForTimeout(1200); await shot(student.page, 'kannada-lesson-film');
await student.page.goto('/'); await student.at('theme').click(); await student.page.waitForTimeout(700); await shot(student.page, 'student-home-dark');
await student.page.setViewportSize({ width: 390, height: 844 }); await student.page.goto('/grade/7'); await shot(student.page, 'phone-dark');
await student.at('theme').click(); await student.page.goto('/book/c5-evs-water/read'); await student.page.locator('article').waitFor(); await shot(student.page, 'phone-reader');
await student.page.evaluate(() => navigator.serviceWorker.ready.then(() => true)); await server.off();
await student.page.goto('/grade/5/maths'); await student.at('book-new').click(); await student.at('view-offline').click(); await student.page.locator('main canvas').first().waitFor(); await shot(student.page, 'phone-server-off');
await context.close(); await server.on();

const sim = await browser.newPage({ viewport: { width: 1366, height: 768 }, colorScheme: 'light' });
await sim.goto(server.url); await sim.locator('[data-sim=simulation]').click();
for (let i = 1; i <= 7; i++) {
  await sim.locator('[data-sim=step]').filter({ hasText: new RegExp(`^${i} /`) }).waitFor();
  await sim.locator('[data-sim=step-next][data-playing=false]').waitFor({ timeout: 90_000 });
  if (i < 7) await sim.locator('[data-sim=step-next]').click();
}
await shot(sim, 'live-simulation');
await browser.close(); await server.end();
console.log(`${n} pictures in ${OUT}`);
