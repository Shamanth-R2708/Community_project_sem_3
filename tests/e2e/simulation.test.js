// The guided simulation, from the login page to the last step and out again.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { makeServer, launch, device, windowOf } from '../lib/browser.js';

let server, browser;
before(async () => { server = await makeServer(4312); browser = await launch(); });
after(async () => { await browser?.close(); await server?.end(); });

for (const [lang, viewport] of [['en', { width: 1366, height: 768 }], ['kn', { width: 390, height: 844 }]]) {
  test(`all 16 steps, Back, Restart and Exit (${lang}, ${viewport.width} px)`, { timeout: 400000 }, async () => {
    const context = await device(browser, server.url, { viewport });
    await context.addInitScript((l) => { if (!localStorage.getItem('lang')) localStorage.setItem('lang', l); }, lang);
    const w = await windowOf(context, 'teacher');
    const { page, at } = w;
    const reach = async (n) => {
      await at('step').filter({ hasText: new RegExp(`^${n} /`) }).waitFor();
      const end = Date.now() + 90000;
      for (;;) {
        if (await page.locator('main [role=alert]').count()) assert.fail(`step ${n}: ${await page.locator('main [role=alert]').first().textContent()}`);
        if (await at('step-next').getAttribute('data-playing') === 'false' && !await page.locator('main [role=status]').count()) return;
        if (Date.now() > end) assert.fail(`step ${n} did not finish`);
        await page.waitForTimeout(100);
      }
    };
    await page.goto('/'); await at('simulation').click();
    for (let n = 1; n <= 16; n++) { await reach(n); if (n < 16) await at('step-next').click(); }
    await at('step-back').click(); await reach(15);
    await at('restart').click(); await reach(1);
    await at('exit').click(); await at('submit').waitFor();
    // nothing of it was real
    await w.logIn(); await page.locator('[aria-invalid=true]').first().waitFor();
    assert.deepEqual(w.errors, []);
    await context.close();
  });
}
