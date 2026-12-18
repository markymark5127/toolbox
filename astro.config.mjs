import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Production domain. SITE_URL (a build variable) can override it, e.g. for previews.
const site = process.env.SITE_URL || 'https://tapthetool.com';

export default defineConfig({
  site,
  trailingSlash: 'always',
  build: { format: 'directory' },
  // pdf-lib and the HEIC decoder are big but only load when a tool needs them.
  vite: { build: { chunkSizeWarningLimit: 1600 } },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/offline/'),
    }),
  ],
});
