import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { TOOLS, toolUrl } from '../src/tools/catalog';
import { CATEGORIES } from '../src/tools/categories';

const fixture = (f: string) => new URL(`./fixtures/${f}`, import.meta.url).pathname;

const trackErrors = (page: Page) => {
  const errors: string[] = [];
  // Only count errors from our own pages, not third-party ad scripts.
  const ours = (url?: string) => !url || url.startsWith('http://localhost');
  page.on('pageerror', (e) => ours((e.stack || '').match(/https?:\/\/[^\s)]+/)?.[0]) && errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && ours(m.location().url) && errors.push(m.text()));
  return errors;
};

test('home page lists every tool and search filters', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('[data-all] .tool-card')).toHaveCount(TOOLS.length);
  await page.fill('#q', 'heic');
  const hits = page.locator('[data-results] .tool-card');
  await expect(hits.first()).toBeVisible();
  for (const t of await hits.allTextContents()) expect(t.toLowerCase()).toContain('heic');
  await page.fill('#q', 'zzzznotatool');
  await expect(page.locator('[data-none]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('every tool and category page renders without errors', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  for (const c of CATEGORIES) {
    await page.goto(`/${c.id}/`);
    await expect(page.locator('h1')).toBeVisible();
  }
  for (const t of TOOLS) {
    await page.goto(toolUrl(t));
    await expect(page.locator('h1'), t.slug).toHaveText(t.name);
    if (t.kind.type === 'calc') await expect(page.locator('.result-main, .alert').first(), t.slug).toBeVisible();
    // Nothing on the page should be wider than the phone screen.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${t.slug} horizontal overflow`).toBeLessThanOrEqual(1);
  }
  expect(errors).toEqual([]);
});

test('calculator updates live and puts inputs in the URL', async ({ page }) => {
  await page.goto('/health/tdee-calculator/');
  await page.selectOption('select[name=units]', 'metric');
  await page.fill('input[name=kg]', '80');
  await page.fill('input[name=cm]', '180');
  await page.fill('input[name=age]', '30');
  await page.selectOption('select[name=activity]', '1.55');
  await expect(page.locator('.result-main strong')).toHaveText('2,759 kcal/day');
  await expect(page).toHaveURL(/units=metric/);
  // Shared link restores the same numbers.
  await page.goto(page.url());
  await expect(page.locator('.result-main strong')).toHaveText('2,759 kcal/day');
  // Imperial-only inputs are hidden in metric mode.
  await expect(page.locator('[data-field=lb]')).toBeHidden();
});

test('drywall calculator switches between room size and measured area', async ({ page }) => {
  await page.goto('/diy/drywall-calculator/');
  await expect(page.locator('.result-main strong')).toHaveText('17 sheets');
  await expect(page.locator('[data-field=wallArea]')).toBeHidden();
  await page.selectOption('select[name=mode]', 'area');
  await expect(page.locator('[data-field=length]')).toBeHidden();
  await page.fill('input[name=wallArea]', '1000');
  await expect(page.locator('.result-main strong')).toHaveText('35 sheets'); // 1,100 / 32 = 34.4
});

test('converts PNG to JPG in the browser', async ({ page }) => {
  await page.goto('/image/png-to-jpg/');
  await page.setInputFiles('[data-imgconv] input[type=file]', fixture('sample.png'));
  await page.click('[data-go]');
  const save = page.locator('[data-list] a[download]');
  await expect(save).toHaveAttribute('download', 'sample.jpg');
  const download = page.waitForEvent('download');
  await save.click();
  const file = await (await download).path();
  const bytes = readFileSync(file!);
  expect([bytes[0], bytes[1]]).toEqual([0xff, 0xd8]); // JPEG magic
});

test('makes one PDF from images', async ({ page }) => {
  await page.goto('/image/png-to-pdf/');
  await page.setInputFiles('[data-imgconv] input[type=file]', [fixture('sample.png'), fixture('sample.png')]);
  await page.click('[data-go]');
  await expect(page.locator('[data-status]')).toContainText('2 pages');
  const download = page.waitForEvent('download');
  await page.locator('[data-status] a[download]').click();
  const bytes = readFileSync((await (await download).path())!);
  expect(bytes.subarray(0, 4).toString()).toBe('%PDF');
});

test('merges PDFs', async ({ page }) => {
  await page.goto('/pdf/merge-pdf/');
  await page.setInputFiles('[data-pdfmerge] input[type=file]', [fixture('a.pdf'), fixture('b.pdf')]);
  await page.click('[data-go]');
  await expect(page.locator('[data-status]')).toContainText('Merged 2 files');
});

test('splits a PDF by range', async ({ page }) => {
  await page.goto('/pdf/split-pdf/');
  await page.setInputFiles('[data-pdfsplit] input[type=file]', fixture('b.pdf'));
  await expect(page.locator('[data-info]')).toContainText('3 pages');
  await page.fill('[data-ranges]', '1, 3');
  await page.click('[data-go]');
  await expect(page.locator('[data-out] a[download]')).toHaveAttribute('download', 'b-pages.pdf');
});

test('dev tools work', async ({ page }) => {
  await page.goto('/dev/json-formatter/');
  await page.fill('[data-in]', '{"a":[1,2]}');
  await page.click('[data-act=format]');
  await expect(page.locator('[data-in]')).toHaveValue('{\n  "a": [\n    1,\n    2\n  ]\n}');
  await page.fill('[data-in]', '{"a":}');
  await page.click('[data-act=format]');
  await expect(page.locator('.alert-err')).toBeVisible();

  await page.goto('/dev/base64/');
  await page.fill('[data-in]', 'hello 👋');
  await page.click('[data-act=enc]');
  await expect(page.locator('[data-out]')).toHaveValue('aGVsbG8g8J+Riw==');
});

test.describe('unix timestamp converter', () => {
  test.use({ timezoneId: 'America/New_York' });
  test('converts both ways and reads ?ts= links', async ({ page }) => {
    await page.goto('/dev/unix-timestamp/');
    await expect(page.locator('[data-now]')).toHaveText(/^\d{10}$/);
    const out = page.locator('[data-ts-out]');
    await expect(out).toContainText('UTC'); // starts filled in with the current time

    await page.fill('[data-ts-in]', '1700000000');
    await expect(out).toContainText('2023-11-14T22:13:20.000Z');
    await expect(out).toContainText('Read as seconds');
    await expect(page).toHaveURL(/\?ts=1700000000$/);
    await page.fill('[data-ts-in]', 'abc');
    await expect(out.locator('.alert-err')).toBeVisible();

    // 17:13:20 in New York (EST, UTC−5) is 22:13:20 UTC.
    const dt = page.locator('[data-dt-out] .result-main');
    await page.fill('[data-dt-in]', '2023-11-14T17:13:20');
    await expect(dt).toContainText('1700000000');
    await page.fill('[data-dt-in]', '2023-11-14T22:13:20');
    await page.selectOption('[data-dt-zone]', 'utc');
    await expect(dt).toContainText('1700000000');

    await page.goto('/dev/unix-timestamp/?ts=1700000000123');
    await expect(out).toContainText('Read as milliseconds');
    await expect(out).toContainText('2023-11-14T22:13:20.123Z');
  });
});

test.describe('discord timestamp generator', () => {
  test.use({ timezoneId: 'America/New_York', permissions: ['clipboard-read', 'clipboard-write'] });
  test('makes, copies and reads tags', async ({ page }) => {
    await page.goto('/gaming/discord-timestamp-generator/');
    const rows = page.locator('[data-out] .dts-row');
    await expect(rows).toHaveCount(9); // starts filled in
    const relative = page.locator('[data-style="R"]');

    // 17:13:20 in New York is 07:13:20 the next day in Tokyo.
    await page.fill('[data-when]', '2023-11-14T17:13:20');
    await expect(relative).toContainText('<t:1700000000:R>');
    await page.selectOption('[data-zone]', 'Asia/Tokyo');
    await page.fill('[data-when]', '2023-11-15T07:13:20');
    await expect(relative).toContainText('<t:1700000000:R>');
    await expect(page).toHaveURL(/\?ts=1700000000$/);
    await relative.getByRole('button').click();
    await expect(relative.getByRole('button')).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('<t:1700000000:R>');
    await page.click('[data-add="86400"]');
    await expect(relative).toContainText('<t:1700086400:R>');

    // A time skipped by daylight saving gives a warning, not a wrong tag.
    await page.selectOption('[data-zone]', 'America/New_York');
    await page.fill('[data-when]', '2026-03-08T02:30:00');
    await expect(page.locator('[data-note] .alert-err')).toBeVisible();
    await expect(rows).toHaveCount(0);

    await page.fill('[data-tag]', '<t:1700000000:T>');
    await expect(page.locator('[data-tag-out] .result-main')).toContainText('5:13:20');
    await page.fill('[data-tag]', 'nope');
    await expect(page.locator('[data-tag-out] .alert-err')).toBeVisible();

    await page.goto('/gaming/discord-timestamp-generator/?ts=1700000000');
    await expect(page.locator('[data-when]')).toHaveValue('2023-11-14T17:13:20');
  });
});

test('PWA basics are served', async ({ request }) => {
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons.some((i: { purpose: string }) => i.purpose === 'maskable')).toBe(true);
  const sw = await request.get('/sw.js');
  expect(sw.ok()).toBe(true);
  expect(await sw.text()).toContain('/offline/');
  expect((await request.get('/robots.txt')).ok()).toBe(true);
  expect((await request.get('/sitemap-index.xml')).ok()).toBe(true);
});

// Galaxy Fold cover (280), iPhone Duo outer (466x678), iPhone Duo inner portrait/landscape (626x890, 890x626).
for (const [w, h] of [[280, 653], [466, 678], [626, 890], [890, 626]]) {
  test(`no sideways scrolling at ${w}x${h}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    for (const path of ['/', ...TOOLS.map(toolUrl)]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${path} overflow at ${w}px`).toBeLessThanOrEqual(1);
    }
    await ctx.close();
  });
}

// Fakes Google's consent API (googlefc + __tcfapi) to check the footer "Privacy choices" link.
for (const gdprApplies of [true, false]) {
  test(`privacy choices link ${gdprApplies ? 'shows and reopens consent' : 'stays hidden'} when GDPR ${gdprApplies ? 'applies' : "doesn't apply"}`, async ({ page }) => {
    await page.route(/googlesyndication|doubleclick|fundingchoices/, (r) => r.abort());
    await page.addInitScript((applies) => {
      const w = window as any;
      w.__revoked = 0;
      w.__tcfapi = (_cmd: string, _v: number, cb: (tc: object, ok: boolean) => void) => cb({ gdprApplies: applies }, true);
      w.googlefc = {
        showRevocationMessage: () => w.__revoked++,
        callbackQueue: { push: (o: Record<string, () => void>) => o.CONSENT_API_READY?.() },
      };
    }, gdprApplies);
    await page.goto('/');
    const link = page.getByRole('button', { name: 'Privacy choices' });
    if (!gdprApplies) {
      await expect(link).toBeHidden();
      return;
    }
    await expect(link).toBeVisible();
    await link.click();
    expect(await page.evaluate(() => (window as any).__revoked)).toBe(1);
  });
}
