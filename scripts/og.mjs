/** Renders public/og.png (1200x630) from the built hero. Run after `npm run build`. */
import { chromium } from 'playwright-core';
import { homedir } from 'node:os';
const { preview } = await import('astro');
const server = await preview({ root: process.cwd(), server: { port: 4330 }, logLevel: 'warn' });
const b = await chromium.launch({ executablePath: process.env.CHROME ?? `${homedir()}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`, args: ['--no-sandbox', '--disable-gpu'] });
const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, colorScheme: 'light', reducedMotion: 'reduce' });
await p.goto('http://localhost:4330/portfolio-website/', { waitUntil: 'networkidle' });
await p.addStyleTag({ content: '.rail{display:none}.hero{padding-block:40px 0}.title{font-size:70px}.hero__grid{grid-template-columns:1.5fr .5fr!important;gap:24px!important}.hero__phone.phone{width:250px}.receipt{left:-110px!important;bottom:0!important;width:560px!important;margin-top:20px!important}.actions,.acct,.map{display:none}.hero .lede{font-size:18px}' });
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(500);
await p.screenshot({ path: 'public/og.png' });
await b.close();
await server.stop();
