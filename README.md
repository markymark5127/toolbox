# Tap the Tool (tapthetool.com)

Free, mobile-first tools that run entirely in the browser — no sign-up, no uploads. Installable as a PWA (Add to Home Screen) and works offline for tools you've opened.

**35 tools at launch:** HEIC/PNG/JPG/WEBP/AVIF/GIF/BMP → JPG/PNG/WEBP/PDF converters, compress & resize images, merge & split PDF, BMR/TDEE/BMI/weight-loss timeline, tip, sales tax, profit margin, freelance rate, concrete, paint, game sensitivity converter, eDPI, JSON formatter, Base64, JWT decoder.

## Stack

- [Astro](https://astro.build) static site, plain TypeScript in the browser (no framework runtime)
- `pdf-lib` (PDFs), `heic2any` (iPhone photos), `fflate` (ZIP) — all lazy-loaded only when used
- Hand-written service worker + web manifest for the PWA
- Vitest (logic) + Playwright (mobile e2e), GitHub Actions CI
- Hosting: Cloudflare Pages free tier (~$10/yr for the domain is the only cost)

## Develop

```bash
npm install
npm run dev          # http://localhost:4321
npm run check        # type check + unit tests + build
npx playwright install chromium && npm run test:e2e
```

Adding tools: see **CLAUDE.md**. Ideas and priorities: **backlog.md**.

## Deploy to Cloudflare (Workers or Pages)

Both work. `wrangler.jsonc` makes a Workers deploy (`npx wrangler deploy`) upload `dist/` as static assets. For Workers, build variables like `SITE_URL` go under the Worker's **Settings → Build → Variables and secrets**.

### Pages

1. Buy a domain (Cloudflare Registrar sells at cost).
2. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git** → pick this repo.
3. Build settings: framework **Astro**, build command `npm run build`, output directory `dist`.
4. Environment variables (Production):
   - `SITE_URL` = `https://yourdomain.com` (used for canonical URLs and the sitemap)
   - `NODE_VERSION` = `22`
   - Later: `PUBLIC_ADSENSE_CLIENT` = `ca-pub-…` and `PUBLIC_CF_ANALYTICS_TOKEN`
5. **Custom domains** → add your domain.
6. Google Search Console + Bing Webmaster Tools → add the site → submit `https://yourdomain.com/sitemap-index.xml`.

Every push to `main` redeploys automatically; pull requests get preview URLs.

## Turning on ads

1. Apply to Google AdSense with the live site (privacy and terms pages are already included).
2. Once approved, paste your `ca-pub-…` id into `adsenseClient` in `src/site.ts` (or set `PUBLIC_ADSENSE_CLIENT` as a **build** variable) and redeploy. This turns on the ad script and fills in `/ads.txt`. Auto ads work immediately; for placed units, create a unit in AdSense and pass its id to `<AdSlot slot="…" />` on the tool page.
3. In AdSense → **Privacy & messaging**, turn on the European regulations (GDPR) consent message. It only shows to EU/UK visitors.
4. Later, as traffic grows: Mediavine Journey (from ~1K sessions/month), then Raptive (25K pageviews).

## Privacy

Files are processed on the device and never uploaded. The only data stored is in the visitor's own browser (recent tools, last calculator inputs).
