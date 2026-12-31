/** Renders the PNG icons from public/favicon.svg. The touch icon is square: iOS rounds it itself. */
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
const svg = readFileSync('public/favicon.svg', 'utf8');
const b = await chromium.launch({ executablePath: process.env.CHROME ?? `${homedir()}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`, args: ['--no-sandbox', '--disable-gpu'] });
for (const [size, file, art] of [
  [96, 'favicon-96.png', svg],
  [180, 'apple-touch-icon.png', svg.replace(' rx="14"', '')],
]) {
  const p = await b.newPage({ viewport: { width: size, height: size } });
  await p.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${art}`);
  await p.screenshot({ path: `public/${file}`, omitBackground: true });
}
await b.close();
