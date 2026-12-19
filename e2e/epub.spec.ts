import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { strToU8, strFromU8, zipSync, unzipSync } from 'fflate';

test('repairs a book while skipping broken and protected siblings', async ({ page }) => {
  const files = {
    'META-INF/container.xml': strToU8('<container><rootfile full-path="OPS/book.opf"/></container>'),
    'OPS/book.opf': strToU8('<package xmlns="http://www.idpf.org/2007/opf"><manifest><item id="a" href="a.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="a"/></spine></package>'),
    'OPS/a.xhtml': strToU8('<html xmlns="http://www.w3.org/1999/xhtml"><body><p data-AmznRemoved="mobi7">A & B 🌿</p></body></html>'),
    'OPS/cover.jpg': new Uint8Array([0xff, 0xd8, 0xff]),
  };
  const book = (name: string, entries: Record<string, Uint8Array>) => ({
    name, mimeType: 'application/epub+zip', buffer: Buffer.from(zipSync(entries)),
  });
  await page.goto('/pdf/epub-cleaner/');
  await page.setInputFiles('[data-epub] input', [
    book('broken.epub', { ...files, 'OPS/a.xhtml': strToU8('<html>') }),
    book('protected.epub', { ...files, 'META-INF/encryption.xml': new Uint8Array() }),
    book('story.epub', files),
  ]);
  await expect(page.getByText('1 of 3 ready to download.')).toBeVisible();
  await expect(page.getByText(/Check XML markup/)).toBeVisible();
  await expect(page.getByText(/Removed 1 mobi7/)).toBeVisible();
  const pending = page.waitForEvent('download');
  await page.getByText('Download cleaned EPUB').click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe('story-cleaned.epub');
  const bytes = readFileSync(await download.path());
  expect(bytes.readUInt16LE(8)).toBe(0);
  expect(bytes.subarray(30, 38).toString()).toBe('mimetype');
  const output = unzipSync(new Uint8Array(bytes));
  expect(strFromU8(output.mimetype)).toBe('application/epub+zip');
  expect(strFromU8(output['OPS/a.xhtml'])).toContain('<p>A &amp; B 🌿</p>');
  expect(output['OPS/cover.jpg']).toEqual(files['OPS/cover.jpg']);
  await page.getByText('Clear results').click();
  await expect(page.locator('[data-results] section')).toHaveCount(0);
});
