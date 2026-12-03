# CLAUDE.md

Eduardo Bogado's portfolio. Astro 7, Tailwind 4, one page (`src/pages/index.astro`), deployed to GitHub Pages by
`.github/workflows/deploy.yml` on push to `main`. Never force push.

- Content rules: only his name, Kyoto University, research area (wording from his approved description: chemical
  compounds, DFT and machine learning, mechanism-aware; never a compound class), public GitHub, the apps. No email,
  phone, address, supervisor, lab, partner, or private data. Nexo screenshots use invented data only.
- Every number shown lives in `src/data/facts.ts` with its reproducing command. Never add one that the public repos
  cannot reproduce.
- Shared tokens: `src/styles/eco-tokens.css` is a byte-identical copy of PM's canonical `tokens.css`; override in
  `global.css`, never edit the copy.
- Before claiming a visual change works: `npm run build && npm run audit`, then look at the PNGs in `.ui/`.
- No em dashes in authored prose. No third-party scripts or analytics.
