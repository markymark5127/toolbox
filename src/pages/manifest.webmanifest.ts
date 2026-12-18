import type { APIRoute } from 'astro';
import { SITE } from '../site';

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify(
      {
        name: `${SITE.name} — Free Tools`,
        short_name: SITE.name,
        description: SITE.description,
        id: '/',
        start_url: '/?source=pwa',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f6f7fb',
        theme_color: SITE.themeColor,
        categories: ['utilities', 'productivity'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'HEIC to JPG', url: '/image/heic-to-jpg/' },
          { name: 'Merge PDF', url: '/pdf/merge-pdf/' },
          { name: 'TDEE Calculator', url: '/health/tdee-calculator/' },
          { name: 'Tip Calculator', url: '/money/tip-calculator/' },
        ].map((s) => ({ ...s, icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] })),
      },
      null,
      2,
    ),
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
