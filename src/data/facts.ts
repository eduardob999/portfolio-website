/**
 * Every number the page shows, with the command or file that reproduces it.
 *
 * Rule for this file: a number goes in only if someone with the public repository can get it again.
 * `source` is printed under the number on the page; `repo` and `at` say where and when it was measured.
 */
export type Fact = { value: string; label: string; source: string };

export const KANJIBA_COMMIT = '8b26869';
export const MEASURED = '31 Dec 2026';

export const kanjiba = {
  live: 'https://eduardob999.github.io/kanji-app/',
  repo: 'https://github.com/eduardob999/kanji-app',
  facts: {
    kanji: { value: '2,211', label: 'kanji, every JLPT level', source: 'decks/index.json, kanji counts' },
    words: { value: '7,526', label: 'words, each with its reading', source: 'decks/index.json, vocab counts' },
    tests: { value: '559', label: 'automated tests, all passing', source: 'npm test → 49 files, 559 passed' },
    drawable: { value: '0', label: 'kanji you cannot draw', source: 'strokes/unsupported.json, characters → []' },
  } satisfies Record<string, Fact>,
  handwriting: {
    before: { value: '6.7 MB', label: 'reference patterns as published', source: 'kanjicanvas ref-patterns.js, 6,705,472 bytes' },
    after: { value: '509 kB', label: 'what the phone downloads, once', source: 'gzip -c public/strokes/kanji.json | wc -c → 509,301' },
  } satisfies Record<string, Fact>,
} as const;

export const jlpt = {
  live: 'https://eduardob999.github.io/jlpt-app/',
  repo: 'https://github.com/eduardob999/jlpt-app',
} as const;
