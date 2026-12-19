import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Indirizzo definitivo del sito: cambialo qui (o con la variabile SITE_URL su Cloudflare) se il nome cambia.
const site = process.env.SITE_URL || 'https://tokenmath.pages.dev';

export default defineConfig({
  site,
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  integrations: [sitemap({ filter: (page) => !page.includes('/embed/') })],
});
