# portfolio-website

Eduardo Bogado's portfolio: one page, built with Astro 7 and Tailwind 4, deployed to GitHub Pages at
<https://eduardob999.github.io/portfolio-website/>.

The page is built like a talk (the design language of the lotfill talk deck): a segmented progress rail, one claim per
section, a "what is shown / verdict" strip, and a source line under every number. Every number on the page lives in
`src/data/facts.ts` with the command or file that reproduces it.

```bash
npm install
npm run dev       # local server
npm run build     # astro check + static build to dist/
npm run audit     # renders 390x844 and 1440x900, light and dark, into .ui/ and checks them
node scripts/og.mjs   # re-renders public/og.png from the built hero
```

`npm run audit` fails on a console error, a failed request, an image without alt text, more or fewer than one `h1`,
sideways scroll, text under 12 px, a control under 44 px, or text under WCAG AA contrast. `AUDIT_URL=<url>` audits a
deployed copy instead.

Screenshots in `src/assets/shots/` are renders of each app's own preview harness. The Nexo ones use invented data only.

`ui.html` at the repo root is an unrelated mock-up from June 2026, kept as it was and not served.

Started from the [DevPortfolio](https://github.com/RyanFitzgerald/devportfolio) template by Ryan Fitzgerald (MIT,
see `LICENSE.md`); the template's components have since been replaced.
