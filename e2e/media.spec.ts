import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const clip = new URL('./fixtures/clip.webm', import.meta.url).pathname; // 4 s, VP9 + Opus

async function run(page: Page, url: string, setup: (page: Page) => Promise<void>) {
  await page.goto(url);
  await page.setInputFiles('[data-media] input[type=file]', clip);
  await expect(page.locator('[data-info]')).toContainText('0:04');
  await setup(page);
  await page.click('[data-go]');
  const save = page.locator('[data-out] a[download]');
  await expect(save).toBeVisible({ timeout: 25_000 });
  const download = page.waitForEvent('download');
  await save.click();
  const d = await download;
  return { name: d.suggestedFilename(), bytes: readFileSync((await d.path())!) };
}

test('extracts part of a video as MP3', async ({ page }) => {
  const { name, bytes } = await run(page, '/video/video-to-mp3/', async (p) => {
    await p.check('[data-partial]');
    await p.fill('[data-start]', '1');
    await p.fill('[data-end]', '3');
    await expect(p.locator('[data-length]')).toHaveText('Clip length: 0:02');
  });
  expect(name).toBe('clip-clip.mp3');
  // ID3 tag or an MPEG frame sync at the start.
  const head = bytes.subarray(0, 3).toString('latin1');
  expect(head === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)).toBe(true);
  // 2 s at 192 kbps ≈ 48 KB — well under the full 4 s.
  expect(bytes.length).toBeGreaterThan(20_000);
  expect(bytes.length).toBeLessThan(80_000);
});

test('extracts audio as WAV', async ({ page }) => {
  const { name, bytes } = await run(page, '/video/video-to-mp3/', async (p) => {
    await p.selectOption('[data-to]', 'wav');
  });
  expect(name).toBe('clip.wav');
  expect(bytes.subarray(0, 4).toString('latin1')).toBe('RIFF');
  expect(bytes.subarray(8, 12).toString('latin1')).toBe('WAVE');
});

test('trims a video keeping its format', async ({ page }) => {
  const { name, bytes } = await run(page, '/video/trim-video/', async (p) => {
    await p.fill('[data-start]', '0:01');
    await p.fill('[data-end]', '0:02.5');
    await p.check('[data-exact]');
  });
  expect(name).toBe('clip-clip.webm');
  expect([...bytes.subarray(0, 4)]).toEqual([0x1a, 0x45, 0xdf, 0xa3]); // EBML
  expect(bytes.length).toBeLessThan(readFileSync(clip).length);
});

test('rejects an end before the start', async ({ page }) => {
  await page.goto('/video/trim-video/');
  await page.setInputFiles('[data-media] input[type=file]', clip);
  await expect(page.locator('[data-info]')).toContainText('0:04');
  await page.fill('[data-start]', '3');
  await page.fill('[data-end]', '1');
  await page.click('[data-go]');
  await expect(page.locator('[data-status] .alert-err')).toHaveText('End must be after start.');
});

test('converts WebM to MP4', async ({ page }) => {
  test.setTimeout(60_000);
  const { name, bytes } = await run(page, '/video/video-converter/', async (p) => {
    await p.selectOption('[data-to]', 'mp4');
  });
  expect(name).toBe('clip.mp4');
  expect(bytes.subarray(4, 8).toString('latin1')).toBe('ftyp');
});
