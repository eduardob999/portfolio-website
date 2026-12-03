// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// Project site on GitHub Pages: https://eduardob999.github.io/portfolio-website/
export default defineConfig({
  site: 'https://eduardob999.github.io',
  base: '/portfolio-website',
  trailingSlash: 'ignore',
  // Two typefaces with separate jobs, the pair the lotfill talk deck uses.
  // Self-hosted at build time, latin subset only; no request leaves the site at runtime.
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'Space Grotesk',
      cssVariable: '--font-display',
      weights: [500, 700],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['system-ui', 'sans-serif'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Inter',
      cssVariable: '--font-body',
      weights: [400, 500, 600],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['system-ui', 'sans-serif'],
    },
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
