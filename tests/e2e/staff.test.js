// Every teacher and office task, done through the screens and then read back.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeServer, launch, device } from '../lib/browser.js';

const DESK = { viewport: { width: 1200, height: 850 }, acceptDownloads: true };
let server, other, browser;
before(async () => { server = await makeServer(4312); other = await makeServer(4313, []); browser = await launch(); });
after(async () => { await browser?.close(); await server?.end(); await other?.end(); });

const sure = async (d, scope, name) => { await scope.getByRole('button', { name, exact: true }).click(); await scope.getByRole('button', { name: 'Yes', exact: true }).click(); };

test('a quiz travels from one teacher to every school', async (t) => {
  const teacher = await device(browser, server.url, DESK);
  const { page, button } = teacher;
  await teacher.staff('savitha');
  await page.getByRole('link', { name: /Class 5A/ }).waitFor();

  await t.test('unsaved work survives a closed window', async () => {
    await page.goto('/teach/work/quiz/new');
    await page.getByLabel('Title, English').fill('Wells and rain');
    await page.getByLabel('Title, ಕನ್ನಡ').fill('ಬಾವಿ ಮತ್ತು ಮಳೆ');
    await page.reload();
    await page.getByText('Your unsaved work from last time is here.').waitFor();
    assert.equal(await page.getByLabel('Title, English').inputValue(), 'Wells and rain');
  });

  await t.test('make, publish and share it', async () => {
    await page.getByLabel('Chapter').selectOption('c5-evs-water');
    await page.getByLabel('Question, English').fill('Where does well water come from?');
    // The second box is left empty on purpose: the right answer must still be right.
    await page.getByLabel('Choice 1, English').fill('From a pipe');
    await page.getByLabel('Choice 3, English').fill('From rain in the ground');
    await page.getByRole('radio').nth(2).check();
    await page.getByLabel('Why is it right?, English').fill('Rain seeps down and fills wells.');
    await button('Save').click();
    await page.getByText('Draft. Only you can see it.').waitFor();
    await button('Publish in my school').click();
    await page.getByText('Published in your school', { exact: true }).waitFor();
    await button('Share with all schools').click();
    await page.getByText(/Waiting for the office/).waitFor();
  });

  await t.test('a student of the school can already play it, another school cannot', async () => {
    const s = await device(browser, server.url);
    await s.student('Asha M.');
    await s.page.getByText('Asha Mallappa').waitFor();
    await s.page.goto('/chapter/c5-evs-water');
    await s.page.getByRole('link', { name: /Wells and rain/ }).click();
    await s.quiz(['From rain in the ground']);
    await s.page.getByRole('heading', { name: 'Every answer right!' }).waitFor();
    await s.sent();
    await s.context.close();
    const v = await device(browser, server.url);
    await v.page.goto('/chapter/c5-evs-water');
    await v.page.getByText('Try the quiz').waitFor();
    assert.equal(await v.page.getByText('Wells and rain').count(), 0);
    await v.context.close();
  });

  await t.test('the office reads it and shares it', async () => {
    const office = await device(browser, server.url, DESK);
    await office.staff('headmaster');
    await office.button('Read it').click();
    await office.page.getByText('Rain seeps down and fills wells.').waitFor();
    await office.button('Share with all schools').click();
    await office.page.getByText('Nothing is waiting').waitFor();
    await office.context.close();
    const v = await device(browser, server.url);
    await v.page.goto('/chapter/c5-evs-water');
    await v.page.getByText('Wells and rain').waitFor();
    await v.context.close();
  });

  await t.test('the teacher sees the new state, and the class result', async () => {
    await page.reload();
    await page.getByText('Shared with all schools', { exact: true }).waitFor();
    await page.goto('/teach'); await page.getByRole('link', { name: /Class 5A/ }).click();
    await page.getByText('Wells and rain').waitFor();
  });
  assert.deepEqual(teacher.errors, []);
  await teacher.context.close();
});

test('notes with a photo, and an uploaded PDF', async () => {
  const d = await device(browser, server.url, DESK);
  const { page, button } = d;
  await d.staff('savitha');
  await page.getByRole('link', { name: /Class 5A/ }).waitFor();
  // A large "phone photo" made in the browser: noisy, so it does not compress easily.
  const photo = Buffer.from(await page.evaluate(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 3000, height: 2000 }); const g = c.getContext('2d');
    const im = g.createImageData(3000, 2000); for (let i = 0; i < im.data.length; i += 4) { const v = (i / 4) % 251; im.data.set([v, (v * 7) % 255, Math.random() * 90, 255], i); } g.putImageData(im, 0, 0);
    return c.toDataURL('image/jpeg', 0.95).split(',')[1];
  }), 'base64');
  await page.goto('/teach/work/note/new');
  await page.getByLabel('Title, English').fill('Our school well');
  await page.getByLabel('Chapter').selectOption('c5-evs-water');
  await page.getByLabel('Paragraph, English').fill('It is 40 years old.');
  await button('Picture').click();
  await page.locator('input[type=file]').setInputFiles({ name: 'well.jpg', mimeType: 'image/jpeg', buffer: photo });
  await page.getByText(/This picture will take/).waitFor();
  await page.getByLabel('About the picture, English').fill('The well behind Class 5');
  await button('Save').click();
  await button('Publish in my school').click();
  await page.getByText('Published in your school', { exact: true }).waitFor();
  await page.getByRole('link', { name: 'Open', exact: true }).first().click();
  await page.getByText('It is 40 years old.').waitFor();
  const img = page.getByAltText('The well behind Class 5');
  assert.ok(await img.evaluate((e) => e.decode().then(() => e.naturalWidth > 300)));

  await page.goto('/teach/work');
  await page.getByRole('link', { name: 'Edit', exact: true }).first().click();
  await page.getByLabel('Paragraph, English').fill('It is 41 years old.');
  await button('Save').click();
  await page.getByRole('link', { name: 'Open', exact: true }).first().click();
  await page.getByText('It is 41 years old.').waitFor();

  await page.goto('/teach/work/file');
  await page.locator('input[type=file]').setInputFiles({ name: 'notes.docx', mimeType: 'application/msword', buffer: Buffer.from('no') });
  await page.getByText('This kind of file cannot be used here.').waitFor();
  await page.locator('input[type=file]').setInputFiles('content/media/fractions-worksheet.pdf');
  await page.getByLabel('Title, English').fill('Extra sheet');
  await page.getByLabel('Chapter').selectOption('c5-maths-fractions');
  await button('Save').click();
  const row = page.getByRole('listitem').filter({ hasText: 'Extra sheet' });
  await row.getByRole('button', { name: 'Publish in my school' }).click();
  await row.getByRole('link', { name: 'Open' }).click();
  await page.getByText('Page 1 of 1').waitFor();

  await page.goto('/teach/work');
  await sure(d, page.getByRole('listitem').filter({ hasText: 'Extra sheet' }), 'Delete');
  await page.getByText('Extra sheet').waitFor({ state: 'detached' });
  assert.deepEqual(d.errors, []);
  await d.context.close();
});

test('students, picture slips and set work', async () => {
  const d = await device(browser, server.url, DESK);
  const { page, button } = d;
  await d.staff('savitha');
  await page.getByRole('link', { name: /Class 5A/ }).click();
  await button('Students').click();
  await button('Add students').first().click();
  await page.getByLabel('Names').fill('Nagaveni Hosamani\n\nImran Sheikh\n');
  await button('Add 2 students').click();
  const slip = page.getByRole('listitem').filter({ hasText: 'Nagaveni Hosamani' }).first();
  await slip.waitFor();
  const pin = await slip.locator('ol li').allInnerTexts();
  assert.equal(pin.length, 4);
  await button('I have them').click();
  await page.getByRole('row', { name: /Nagaveni/ }).waitFor();

  await button('Set work').click();
  await page.getByLabel('Chapter').selectOption('c5-maths-area');
  await page.getByLabel('Message to the class').fill('Measure your desk first');
  await page.getByLabel('Finish by').fill('2027-01-15');
  await button('Give this work').click();
  await page.getByRole('listitem').filter({ hasText: 'Measure your desk first' }).waitFor();

  const s = await device(browser, server.url);
  await s.student(/Nagaveni/, { pin: pin.map((p) => p.trim()) });
  await s.page.getByText('Measure your desk first').waitFor();
  await s.context.close();

  await button('Students').click();
  await sure(d, page.getByRole('row', { name: /Imran/ }), 'Remove');
  await page.getByRole('row', { name: /Imran/ }).waitFor({ state: 'detached' });
  assert.deepEqual(d.errors, []);
  await d.context.close();
});

test('the office adds a school, a class and a teacher, who must choose a password', async () => {
  const d = await device(browser, server.url, DESK);
  const { page, button } = d;
  await d.staff('headmaster');
  await page.getByRole('link', { name: 'People' }).click();
  await button('Add a school').click();
  const box = page.getByRole('dialog');
  await box.getByLabel('Name of the school, English').fill('Government School, Tavarekere');
  await box.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('heading', { name: 'Government School, Tavarekere' }).waitFor();
  await button('Add a class').click();
  await box.getByLabel('School').selectOption({ label: 'Government School, Tavarekere' });
  await box.getByLabel('Class', { exact: true }).selectOption('7');
  await box.getByRole('button', { name: 'Add', exact: true }).click();
  await box.waitFor({ state: 'hidden' });
  await button('Add a teacher').click();
  await box.getByLabel('Name', { exact: true }).fill('Rekha');
  await box.getByLabel('Username').fill('rekha');
  await box.getByLabel('School').selectOption({ label: 'Government School, Tavarekere' });
  await box.getByRole('button', { name: 'Add', exact: true }).click();
  const password = await page.locator('dialog dd').last().innerText();
  await box.getByRole('button', { name: 'Close' }).click();
  const school = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Government School, Tavarekere' }) });
  await school.getByRole('button', { name: 'Set teachers' }).click();
  await box.getByLabel('Rekha').check();
  await box.getByRole('button', { name: 'Save' }).click();
  await school.getByRole('row', { name: /Rekha/ }).waitFor();

  const n = await device(browser, server.url, DESK);
  await n.staff('rekha', password);
  await n.page.getByText('You were given a temporary password.').waitFor();
  await n.page.goto('/library'); // no way round it
  await n.page.getByText('You were given a temporary password.').waitFor();
  await n.page.getByLabel('Present password').fill(password);
  await n.page.getByLabel('New password').fill('my own words');
  await n.button('Save').click();
  await n.page.getByRole('link', { name: /Class 7A/ }).waitFor();
  assert.equal(await n.page.getByRole('link', { name: 'Office' }).count(), 0);
  await n.page.goto('/admin/people'); // a teacher has no office
  await n.page.getByRole('heading', { name: 'Sign in' }).waitFor();
  await n.context.close();

  await page.getByRole('link', { name: 'Record' }).click();
  await page.getByRole('cell', { name: 'Added a teacher' }).first().waitFor();
  assert.deepEqual(d.errors, []);
  await d.context.close();
});

test('lessons travel by USB to a library that has no internet', async () => {
  const from = await device(browser, server.url, DESK);
  await from.staff('headmaster');
  await from.page.getByRole('link', { name: 'USB packs' }).click();
  const code = await from.page.locator('p.font-mono').first().innerText();
  await from.page.goto('/teach/work');
  await from.button('New chapter').click();
  await from.page.getByLabel('Chapter name, English').fill('Milk to curd');
  await from.page.getByLabel('Subject').selectOption('science');
  await from.button('Add').click();
  await from.page.getByText('The chapter is ready.').waitFor();
  await from.page.goto('/teach/work/note/new');
  await from.page.getByLabel('Title, English').fill('How curd forms');
  await from.page.getByLabel('Chapter').selectOption({ label: 'Science: Milk to curd' });
  await from.page.getByLabel('Paragraph, English').fill('Tiny living things turn milk into curd.');
  await from.button('Save').click();
  await from.button('Publish for everyone').click();
  await from.page.getByText('Shared with all schools', { exact: true }).waitFor();
  await from.page.reload();
  await from.button('Make a USB pack').click();
  await from.page.getByLabel('Name of the pack').fill('December lessons');
  await from.page.getByLabel(/Milk to curd/).check();
  const saving = from.page.waitForEvent('download');
  await from.page.getByRole('button', { name: /^Make the pack/ }).click();
  const file = await (await saving).path();

  const to = await device(browser, other.url, DESK);
  await to.staff('office', 'office-password');
  await to.page.getByLabel('Present password').fill('office-password'); // a new library's first job
  await to.page.getByLabel('New password').fill('a better password');
  await to.button('Save').click();
  await to.page.getByRole('link', { name: 'USB packs' }).click();
  const pick = (buffer) => to.page.locator('input[type=file]').setInputFiles({ name: 'December-lessons.pustaka', mimeType: 'application/zip', buffer });
  const good = readFileSync(file), bad = Buffer.from(good);
  bad[Math.floor(bad.length / 2)] ^= 1;
  await pick(bad);
  await to.page.getByRole('alert').waitFor(); // damaged on the way
  await pick(good);
  await to.page.getByText('You have not used packs from this maker before').waitFor();
  assert.equal((await to.page.locator('p.font-mono').first().innerText()), code);
  assert.ok(await to.button('Install').isDisabled());
  await to.page.getByLabel(/I compared the code/).check();
  await to.button('Install').click();
  await to.page.getByText(/^Installed\. New: 1\./).waitFor();
  await to.page.goto('/library?q=curd');
  await to.page.getByRole('link', { name: /Milk to curd/ }).click();
  await to.page.getByRole('link', { name: /How curd forms/ }).click();
  await to.page.getByText('Tiny living things turn milk into curd.').waitFor();
  assert.deepEqual([...from.errors, ...to.errors], []);
  await from.context.close(); await to.context.close();
});
