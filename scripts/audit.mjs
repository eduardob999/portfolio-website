/**
 * Renders the built site and checks it, the way Kanjiba's `npm run ui` checks the app.
 *
 *   npm run build && npm run audit                       # starts `astro preview` itself on :4329
 *   AUDIT_URL=https://eduardob999.github.io/portfolio-website/ npm run audit   # the live site
 *
 * At 390x844, 768x1024 and 1440x900, light and dark: saves a viewport PNG and a full-page PNG to .ui/, and fails on
 * a console error, a failed request, more or fewer than one h1, an image without alt text, sideways scroll,
 * text under 12 px, a control smaller than 44 px, or a text/background pair under WCAG AA.
 * Set CHROME to use another Chromium; the default is the one Playwright installed on this machine.
 */
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';

const CHROME = process.env.CHROME ?? `${homedir()}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const OUT = process.env.AUDIT_OUT ?? '.ui';
mkdirSync(OUT, { recursive: true });

let server;
let url = process.env.AUDIT_URL;
if (!url) {
  // In-process preview server, so stopping it cannot leave an orphan behind.
  const { preview } = await import('astro');
  server = await preview({ root: process.cwd(), server: { port: 4329 }, logLevel: 'warn' });
  url = 'http://localhost:4329/portfolio-website/';
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(url)).ok) break; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
}
const tag = process.env.AUDIT_URL ? 'live' : 'local';

const sizes = [[390, 844], [768, 1024], [1440, 900]];
const schemes = ['light', 'dark'];
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-gpu'] });
const failures = [];

for (const [w, h] of sizes) for (const scheme of schemes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('requestfailed', (r) => errs.push(`request failed: ${r.url()}`));
  page.on('response', (r) => { if (r.status() >= 400) errs.push(`${r.status()} ${r.url()}`); });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const name = `${tag}-${w}x${h}-${scheme}`;
  await page.screenshot({ path: `${OUT}/${name}.png` });
  // Reveal everything (the staged reveal waits for scroll), load lazy images, then shoot the whole page.
  await page.evaluate(async () => {
    document.querySelectorAll('[data-s]').forEach((e) => e.classList.add('on'));
    document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; });
    await Promise.all(Array.from(document.images).map((i) => i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })));
  });
  for (let y = 0; y < (await page.evaluate(() => document.body.scrollHeight)); y += h) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(250);
  }
  await page.evaluate(async () => {
    await Promise.all(Array.from(document.images).map((i) => i.complete && i.naturalWidth ? null : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 5000); })));
    window.scrollTo(0, 0);
  });
  const broken = await page.evaluate(() => Array.from(document.images).filter((i) => !i.naturalWidth).map((i) => i.currentSrc || i.src));
  for (const b of broken) errs.push(`image did not load: ${b}`);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${name}-full.png`, fullPage: true });

  const report = await page.evaluate(() => {
    const out = [];
    const h1 = document.querySelectorAll('h1').length;
    if (h1 !== 1) out.push(`${h1} h1 elements`);
    document.querySelectorAll('img').forEach((i) => { if (!i.getAttribute('alt')) out.push(`img without alt: ${i.src}`); });
    if (document.documentElement.scrollWidth > window.innerWidth + 1) out.push(`sideways scroll: ${document.documentElement.scrollWidth}px wide`);

    const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
    const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const bgOf = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const c = parse(getComputedStyle(e).backgroundColor);
        if (c && c.a > 0.5) return c;
      }
      return parse(getComputedStyle(document.body).backgroundColor);
    };
    const seen = new Set();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim()) continue;
      const el = n.parentElement;
      if (!el || seen.has(el)) continue;
      seen.add(el);
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[aria-hidden=true]')) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) continue;
      const size = parseFloat(cs.fontSize);
      if (size < 12) out.push(`text under 12px (${size}px): "${n.textContent.trim().slice(0, 40)}"`);
      const fg = parse(cs.color), bg = bgOf(el);
      if (!fg || !bg) continue;
      const r = ratio(fg, bg);
      const large = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700);
      if (r < (large ? 3 : 4.5)) out.push(`contrast ${r.toFixed(2)}:1 "${n.textContent.trim().slice(0, 40)}"`);
    }
    document.querySelectorAll('a, button').forEach((a) => {
      const r = a.getBoundingClientRect();
      if (!r.width) return;
      // Links inside running text are exempt (WCAG 2.5.8 inline exception).
      if (a.closest('p') && !a.classList.contains('btn')) return;
      if (a.classList.contains('skip')) return;
      if (r.height < 44 && r.width < 44) out.push(`target ${Math.round(r.width)}x${Math.round(r.height)}: "${a.textContent.trim().slice(0, 30)}"`);
      else if (r.height < 24) out.push(`target ${Math.round(r.width)}x${Math.round(r.height)}: "${a.textContent.trim().slice(0, 30)}"`);
    });
    return out;
  });
  const all = [...errs.map((e) => `console: ${e}`), ...report];
  console.log(`${name}: ${all.length ? all.length + ' problem(s)' : 'ok'}`);
  for (const p of all) console.log('   ', p);
  failures.push(...all.map((p) => `${name}: ${p}`));
  await ctx.close();
}

// Reduced motion: nothing hidden waiting for an animation.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  const hidden = await page.evaluate(() => Array.from(document.querySelectorAll('[data-s]')).filter((e) => getComputedStyle(e).opacity !== '1').length);
  await page.screenshot({ path: `${OUT}/${tag}-390x844-reduced-motion.png` });
  console.log(`reduced motion: ${hidden ? hidden + ' block(s) hidden' : 'ok'}`);
  if (hidden) failures.push(`reduced motion: ${hidden} hidden`);
  await ctx.close();
}

await browser.close();
await server?.stop();
if (failures.length) { console.log(`\n${failures.length} problem(s)`); process.exit(1); }
console.log('\nall checks passed');
