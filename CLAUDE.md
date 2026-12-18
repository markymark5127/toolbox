# Tap the Tool (tapthetool.com) — instructions for Claude

A free, mobile-first PWA of small tools (images, PDFs, health, money, home & DIY, gaming, dev).
**No accounts, no backend, no uploads.** Every tool runs entirely in the browser. Ads pay for it.

## Commands

```bash
npm run dev        # local dev server
npm run check      # astro check + unit tests + production build  (must pass before any PR)
npm run test:e2e   # Playwright mobile tests against dist/ (run after build)
                   # locally without Playwright's browser: CHROME_PATH=/usr/bin/google-chrome npm run test:e2e
```

## How the site is built

- **Astro, static output.** `src/pages/[category]/[slug].astro` generates one page per tool from the catalog.
- **`src/tools/catalog.ts`** is the single source of truth: every tool's slug, category, title, meta description, how-to, about, FAQ, related tools. Pages, home page, category pages, sitemap and search all come from it.
- **Calculators** use the generic engine: add `src/tools/calcs/<id>.ts` exporting a `CalcDef` (inputs + pure `compute`), then add a catalog entry with `kind: { type: 'calc', calc: '<id>' }`. No UI code needed. Inputs support units, selects, hints and `showWhen`.
- **Image conversion pages** are generated from `PAIRS` in `src/tools/image-formats.ts`. Add a `[from, to]` pair to create a page (input formats must be decodable by browsers or the HEIC decoder; outputs are jpg/png/webp/pdf).
- **Custom tools** (file tools, dev tools) live in `src/components/tools/*.astro`, are registered in `ToolKind` (`src/tools/types.ts`) and `src/components/ToolRenderer.astro`. Put pure logic in `src/lib/*.ts` so it can be unit-tested.
- **PWA:** manifest is `src/pages/manifest.webmanifest.ts`; the service worker is generated after build by `scripts/build-sw.mjs` from `scripts/sw.template.js` (network-first pages, cache-first hashed assets, offline fallback).

## Adding a tool — checklist

1. Logic: calc module or `src/lib` function + component. **No network calls, no server, no AI APIs at runtime.** Heavy libraries must be `import()`-ed lazily inside the click handler.
2. Catalog entry with real content:
   - `title` ≤ 60–70 chars, target search phrase first (e.g. "HEIC to JPG Converter — Free, No Upload").
   - `description` 70–170 chars.
   - `howTo` 2–4 steps, `about` 1–3 paragraphs that genuinely explain (formula, background, gotchas), 2+ FAQs.
   - `keywords` for on-site search, `related` slugs where useful.
3. Tests: add cases to `tests/*.test.ts` that check real numbers against a hand-worked example. The catalog test enforces content limits.
4. Mobile: inputs ≥ 48px tall, font-size ≥ 16px (no iOS zoom), no horizontal overflow (an e2e test checks every page).
5. `npm run check` and `npm run test:e2e` pass.
6. Update `backlog.md` (move the item to Shipped with the date).

## Quality and safety rules

- Every page must be genuinely useful — no thin or near-duplicate pages, no keyword stuffing. Google's scaled-content policy can sink the whole domain.
- **Health tools:** cite the formula, set `disclaimer: 'health'`, never output calorie targets below 1,200 (women) / 1,500 (men), never compute goals below BMI 18.5, cap weight loss at 2 lb/week. When in doubt, refuse with a kind message.
- **Money tools:** `disclaimer: 'money'`. Don't hard-code tax rates or laws that change unless the tool clearly states the year and source and the backlog has a yearly update task.
- Files never leave the device. Don't add analytics that capture tool inputs.
- Don't add accounts, logins, email capture, or popups beyond the existing install banner.

## Automation (scheduled runs)

When running as the scheduled "add a tool" job:
1. Read `backlog.md`. Refresh scores if new data was provided (Search Console export in `data/`, keyword API results). Score = demand × winnability × ad value ÷ effort (1–5 each).
2. Pick the highest-scoring tool **not already in the catalog** (check `src/tools/catalog.ts`). Skip anything that needs a server, an API key, or medical/legal judgment.
3. Build it on a new branch `tool/<slug>`, following the checklist above.
4. Open a pull request titled `Add <Tool name>` with: why it was chosen (scores + data), what it does, test results, and a draft Reddit/forum post the owner can use manually.
5. Never merge, never push to `main`, never post to social media or forums yourself.
