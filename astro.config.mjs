// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://afitechnologies.co.in',
  // Old WordPress URLs all ended in a trailing slash. Keeping that format means
  // every existing inbound link and ranking survives the migration untouched.
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  // /thank-you/ is noindex: it is only where the quote form lands without JS.
  integrations: [sitemap({ lastmod: new Date(), filter: (page) => !page.endsWith('/thank-you/') })],
  image: { responsiveStyles: true },
  compressHTML: true,
  vite: {
    build: {
      // public/.htaccess sends `script-src 'self'`, which blocks inline scripts,
      // and Astro inlines small ones by default. Keep every script a file.
      // Returning undefined leaves the stylesheet threshold at its default.
      assetsInlineLimit: (file) => (file.endsWith('.js') ? false : undefined),
    },
  },
});
