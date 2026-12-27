// Draws the home-screen icons from web/public/icon.svg. Run after changing it:
//   node tools/icons.js
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const pub = fileURLToPath(new URL('../web/public/', import.meta.url));
const svg = readFileSync(`${pub}icon.svg`, 'utf8');
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });
for (const [name, size, pad] of [['icon-192', 192, 0], ['icon-512', 512, 0], ['icon-mask', 512, 0.1]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0;background:${pad ? '#1b2a5b' : 'transparent'}}svg{display:block;width:${size * (1 - 2 * pad)}px;height:${size * (1 - 2 * pad)}px;margin:${size * pad}px}</style>${svg}`);
  await page.screenshot({ path: `${pub}${name}.png`, omitBackground: !pad });
}
await browser.close();
