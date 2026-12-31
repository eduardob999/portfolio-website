/**
 * Takes the app screenshots on the page from the apps' own previews, which hold invented data only.
 *
 *   in kanji-app:  npx vite --port 5391 --strictPort --host 127.0.0.1
 *   in nexo-app:   npx vite --port 5392 --strictPort --host 127.0.0.1
 *   here:          node scripts/shots.mjs kanji nexo        # or one of the two
 *
 * Writes src/assets/shots/<name>-<light|dark>.png at 430x932, twice the density. SHOTS_OUT writes elsewhere.
 */
import { chromium } from 'playwright-core';
import { homedir } from 'node:os';
import { readFileSync } from 'node:fs';

const OUT = process.env.SHOTS_OUT ?? 'src/assets/shots';
const KANJI = process.env.KANJI_URL ?? 'http://127.0.0.1:5391';
const NEXO = process.env.NEXO_URL ?? 'http://127.0.0.1:5392';
const KANJI_REPO = process.env.KANJI_REPO ?? `${homedir()}/git/kanji-app`;
const want = process.argv.slice(2);

let patterns;
function strokesOf(char) {
  patterns ??= JSON.parse(readFileSync(`${KANJI_REPO}/public/strokes/kanji.json`, 'utf8')).patterns;
  return patterns.find(([c]) => c === char)[2];
}

/** Draws a character on the pad with the reference strokes, a little unsteady so it reads as a hand. */
async function draw(page, char) {
  const strokes = strokesOf(char);
  const pad = await page.locator('canvas').first().boundingBox();
  const all = strokes.flat();
  const [x0, x1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))];
  const [y0, y1] = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
  const scale = (pad.width * 0.7) / Math.max(x1 - x0, y1 - y0);
  const at = ([x, y], k) => [
    pad.x + pad.width / 2 + (x - (x0 + x1) / 2) * scale + Math.sin(k * 1.7) * 1.2,
    pad.y + pad.height / 2 + (y - (y0 + y1) / 2) * scale + Math.cos(k * 1.3) * 1.2,
  ];
  let k = 0;
  for (const stroke of strokes) {
    await page.mouse.move(...at(stroke[0], k));
    await page.mouse.down();
    for (const point of stroke.slice(1)) await page.mouse.move(...at(point, (k += 1)), { steps: 3 });
    await page.mouse.up();
    await page.waitForTimeout(80);
  }
  await page.waitForTimeout(600);
}

/** Draws the answer, picks it from the candidates and checks it. */
async function answer(page, char) {
  await draw(page, char);
  await page.locator('button', { hasText: new RegExp(`^${char}$`) }).first().click();
  await page.getByRole('button', { name: 'Check' }).click();
  await page.waitForTimeout(700);
}

/** Answers easy questions until one has enough strokes to show what the pad can do. */
async function reach(page) {
  for (let n = 0; n < 8; n++) {
    const char = await asked(page);
    if (strokesOf(char).length >= 8) return char;
    await answer(page, char);
    await page.getByRole('button', { name: 'Next' }).click();
    await page.waitForTimeout(500);
  }
  throw new Error('no question with eight strokes');
}

/**
 * Nexo's previews are written for testing. For the portfolio the same screens carry invented cards about a book order,
 * put in place of the originals while the preview file is being served. Only the data changes, never the app.
 */
const NEXO_DATA = [
  ['Supervisor asks for the meeting summary before Monday', 'Order the textbook before the shop closes'],
  ['Report for the polymer chemistry course', 'Essay for the statistics course'],
  ['Confirm the lab visit time with the supervisor', 'Reply to the bookshop about the order'],
  ['Seminar 15:00, Building 3 room 204', 'Reading group 15:00, library room 2'],
  ['Which documents the ward office needs', 'Which parcel lockers open on Sunday'],
  ['Reply to the housing office about the lease form', 'Pick up the reserved novel'],
  ['housing@example.org', 'orders@example.org'],
  ['housing form', 'order form'],
  ['Lease form for the winter term', 'Your order for the winter term'],
  ['igned lease form', 'igned order form'],
  ['a copy of my residence card', 'a copy of the receipt'],
  ['a copy of your residence card', 'the receipt'],
  ['Residence card', 'Receipt'],
  ['¥120,000', '¥4,200'],
  ['サンプル不動産', 'サンプル書店'],
  [/\bLab\b/g, 'Library'],
  [/\blab\b/g, 'library'],
  ['kyoto-u-edu.zoom.us', 'meet.example.org'],
];
/** Words that must not be on the portfolio, even as test data. */
const NOT_SHOWN = /supervisor|\blab\b|kyoto|\blease\b|residence|polymer|housing/i;

const SHOTS = {
  kanji: [
    ['kanji-handwriting', `${KANJI}/?bare=1&input=handwriting#/preview/writing`, async (page) => draw(page, await reach(page))],
    ['kanji-reveal', `${KANJI}/?bare=1&input=handwriting#/preview/writing`, async (page) => {
      await answer(page, await reach(page));
    }],
    ['kanji-summary', `${KANJI}/?bare=1#/preview/summary`],
    ['kanji-scheduler', `${KANJI}/?bare=1#/preview/scheduler`],
  ],
  nexo: [
    ['nexo-today', `${NEXO}/#/preview`],
    ['nexo-thread', `${NEXO}/#/preview/thread`],
    ['nexo-drafts', `${NEXO}/#/preview/drafts`],
  ],
};

/** The kanji being asked, found from the readings and meaning on screen in the published decks. */
async function asked(page) {
  await page.waitForSelector('canvas', { timeout: 8000 });
  const text = (await page.evaluate(() => document.body.innerText)).split('\n').map((l) => l.trim());
  const { readdirSync } = await import('node:fs');
  const dir = `${KANJI_REPO}/public/decks`;
  for (const file of readdirSync(dir, { recursive: true }).filter((f) => /kanji.*\.json$/.test(f))) {
    const deck = JSON.parse(readFileSync(`${dir}/${file}`, 'utf8'));
    for (const item of deck.items ?? deck) {
      const meaning = [item.meaning, item.meanings].flat().filter(Boolean).join('; ');
      if (meaning && text.includes(meaning)) return item.kanji ?? item.character ?? item.id;
    }
  }
  throw new Error(`no kanji found for: ${text.join(' ').slice(0, 200)}`);
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? `${homedir()}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`,
  args: ['--no-sandbox', '--disable-gpu'],
});
const jobs = ['light', 'dark'].flatMap((scheme) =>
  Object.entries(SHOTS).filter(([app]) => !want.length || want.includes(app)).flatMap(([, shots]) => shots.map((s) => [scheme, ...s])));
await Promise.all(jobs.map(async ([scheme, name, url, act]) => {
  const page = await browser.newPage({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion: 'reduce' });
  page.setDefaultTimeout(6000);
  page.on('pageerror', (e) => console.log(name, scheme, String(e)));
  if (name.startsWith('nexo')) {
    await page.route('**/src/preview/*.ts*', async (route) => {
      const response = await route.fetch();
      const body = NEXO_DATA.reduce((t, [from, to]) => t.replaceAll(from, to), await response.text());
      await route.fulfill({ response, body });
    });
  }
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  await act?.(page).catch(async (e) => {
    await page.screenshot({ path: `${OUT}/${name}-${scheme}-failed.png` });
    throw e;
  });
  const shown = await page.evaluate(() => document.body.innerText);
  if (name.startsWith('nexo') && NOT_SHOWN.test(shown)) throw new Error(`${name}: "${shown.match(NOT_SHOWN)[0]}" is on the screen`);
  await page.screenshot({ path: `${OUT}/${name}-${scheme}.png` });
  console.log('ok', name, scheme);
}));
await browser.close();
