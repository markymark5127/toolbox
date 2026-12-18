import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Change SITE_URL (or set it in your host's env vars) once you have a domain.
const site = process.env.SITE_URL || 'https://example.com';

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
