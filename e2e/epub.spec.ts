import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { strToU8, strFromU8, zipSync, unzipSync } from 'fflate';

const container = strToU8('<container><rootfile full-path="OPS/book.opf"/></container>');
const opf = (manifest: string, spine: string, meta = '') => strToU8(
  `<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="uid" version="3.0">` +
  `<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">urn:isbn:9780000000001</dc:identifier>${meta}</metadata>` +
  `<manifest>${manifest}</manifest><spine>${spine}</spine></package>`);

const book = (name: string, entries: Record<string, Uint8Array>) => ({
  name, mimeType: 'application/epub+zip', buffer: Buffer.from(zipSync(entries)),
});

async function download(page: Page, index: number) {
  const pending = page.waitForEvent('download');
  await page.getByText('Download cleaned EPUB').nth(index).click();
  const file = await pending;
  return { name: file.suggestedFilename(), bytes: readFileSync(await file.path()) };
}

test('repairs a book while skipping broken and protected siblings', async ({ page }) => {
  const files = {
    'META-INF/container.xml': container,
    'OPS/book.opf': opf('<item id="a" href="a.xhtml" media-type="application/xhtml+xml"/>', '<itemref idref="a"/>'),
    'OPS/a.xhtml': strToU8('<html xmlns="http://www.w3.org/1999/xhtml"><body><p data-AmznRemoved="mobi7">A & B 🌿</p></body></html>'),
    'OPS/cover.jpg': new Uint8Array([0xff, 0xd8, 0xff]),
  };
  await page.goto('/pdf/epub-cleaner/');
  await page.setInputFiles('[data-epub] input[type=file]', [
    book('broken.epub', { ...files, 'OPS/a.xhtml': strToU8('<html>') }),
    book('protected.epub', { ...files, 'META-INF/encryption.xml': strToU8(
      '<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:enc="http://www.w3.org/2001/04/xmlenc#">' +
      '<enc:EncryptedData><enc:EncryptionMethod Algorithm="http://www.w3.org/2001/04/xmlenc#aes128-cbc"/>' +
      '<enc:CipherData><enc:CipherReference URI="OPS/a.xhtml"/></enc:CipherData></enc:EncryptedData></encryption>') }),
    { name: 'notes.epub', mimeType: 'application/epub+zip', buffer: Buffer.from('not a zip') },
    book('story.epub', files),
  ]);
  await expect(page.getByText('1 of 4 ready to download.')).toBeVisible();
  await expect(page.getByText(/Check XML markup/)).toBeVisible();
  await expect(page.getByText(/Skipped. This book is DRM-protected/)).toBeVisible();
  await expect(page.getByText(/Not a readable EPUB/)).toBeVisible();
  await expect(page.getByText('Removed mobi7 markers: 1')).toBeVisible();
  await expect(page.getByText('Set book language to "en" (it was missing)')).toBeVisible();

  const { name, bytes } = await download(page, 0);
  expect(name).toBe('story-cleaned.epub');
  expect(bytes.readUInt16LE(8)).toBe(0); // mimetype stored, not compressed
  expect(bytes.subarray(30, 38).toString()).toBe('mimetype'); // and first in the archive
  const output = unzipSync(new Uint8Array(bytes));
  expect(strFromU8(output.mimetype)).toBe('application/epub+zip');
  const chapter = strFromU8(output['OPS/a.xhtml']);
  expect(chapter.startsWith('<?xml version="1.0" encoding="utf-8"?>')).toBe(true);
  expect(chapter).toContain('<p>A &amp; B 🌿</p>');
  expect(strFromU8(output['OPS/book.opf'])).toMatch(/<dc:language[^>]*>en<\/dc:language>/);
  expect(output['OPS/cover.jpg']).toEqual(files['OPS/cover.jpg']);
  await page.getByText('Clear results').click();
  await expect(page.locator('[data-results] section')).toHaveCount(0);
});

test('fixes every common Send to Kindle problem in one book', async ({ page }) => {
  const uid = 'urn:isbn:9780000000001';
  const key = createHash('sha1').update(uid.replace(/\s/g, '')).digest();
  const font = Uint8Array.from({ length: 3000 }, (_, i) => (i * 7) % 256);
  const hidden = font.slice();
  for (let i = 0; i < 1040; i++) hidden[i] ^= key[i % key.length];

  const latin1 = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  const entries = {
    'mimetype': strToU8('application/wrong'),
    'META-INF/container.xml': container,
    'META-INF/signatures.xml': strToU8('<signatures/>'),
    'META-INF/encryption.xml': strToU8(
      '<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:enc="http://www.w3.org/2001/04/xmlenc#">' +
      '<enc:EncryptedData><enc:EncryptionMethod Algorithm="http://www.idpf.org/2008/embedding"/>' +
      '<enc:CipherData><enc:CipherReference URI="OPS/fonts/body.otf"/></enc:CipherData></enc:EncryptedData></encryption>'),
    'OPS/book.opf': opf(
      '<item id="c1" href="ch1.xhtml" media-type="application/xhtml+xml"/>' +
      '<item id="c2" href="text/ch2.xhtml" media-type="application/xhtml+xml"/>' +
      '<item id="ghost" href="images/gone.png" media-type="image/png"/>' +
      '<item id="pic" href="images/pic.png" media-type="image/png"/>' +
      '<item id="font" href="fonts/body.otf" media-type="font/otf"/>',
      '<itemref idref="c1"/><itemref idref="nope"/><itemref idref="c2"/>',
      '<dc:language>eee</dc:language>'),
    // Windows-1252 chapter: curly quotes and é, no XML declaration, an HTML entity and a stray ampersand.
    'OPS/ch1.xhtml': latin1(
      '<html xmlns="http://www.w3.org/1999/xhtml"><body id="start"><p>\x93Caf\xe9\x94 &eacute;l\xe8ve &copy; R&D</p>' +
      '<img/><img src="images/missing.png"/><img src="images/pic.png" alt="ok"/>' +
      '<a href="text/ch2.xhtml#ch2top">next</a><a href="#start">top</a><a href="text/ch2.xhtml#note">note</a></body></html>'),
    'OPS/text/ch2.xhtml': strToU8(
      '<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><body id="ch2top"><p id="note">Two</p>' +
      '<a href="../ch1.xhtml#start">back</a></body></html>'),
    'OPS/images/pic.png': new Uint8Array([0x89, 0x50, 0x4e, 0x47]),
    'OPS/fonts/body.otf': hidden,
    '__MACOSX/OPS/._ch1.xhtml': new Uint8Array([0]),
    'OPS/.DS_Store': new Uint8Array([0]),
  };

  await page.goto('/pdf/epub-cleaner/');
  await page.selectOption('[data-epub] select', 'fr');
  await page.setInputFiles('[data-epub] input[type=file]', [book('messy.epub', entries)]);
  await expect(page.getByText('1 of 1 ready to download.')).toBeVisible();
  for (const line of [
    'Restored 1 obfuscated font(s) and removed encryption.xml',
    'Set book language to "fr" (it was "eee")',
    'Removed 2 stray system file(s) such as .DS_Store or __MACOSX',
    'Converted WINDOWS-1252 text to UTF-8: 1',
    'Removed images with a missing source: 2',
    'Fixed links that pointed at a chapter body: 3',
    'Removed manifest entries for missing files: 1',
    'Removed broken reading-order entries: 1',
  ]) await expect(page.getByText(line, { exact: true })).toBeVisible();
  await expect(page.getByText(/No cover image is declared/)).toBeVisible();

  const { bytes } = await download(page, 0);
  expect(bytes.subarray(30, 38).toString()).toBe('mimetype');
  const out = unzipSync(new Uint8Array(bytes));
  expect(strFromU8(out.mimetype)).toBe('application/epub+zip');
  expect(Object.keys(out).filter((p) => /DS_Store|__MACOSX|signatures|encryption/.test(p))).toEqual([]);
  expect(out['OPS/fonts/body.otf']).toEqual(font);

  const ch1 = strFromU8(out['OPS/ch1.xhtml']);
  expect(ch1.startsWith('<?xml version="1.0" encoding="utf-8"?>')).toBe(true);
  expect(ch1).toContain('<p>“Café” élève © R&amp;D</p>');
  expect(ch1).not.toContain('missing.png');
  expect(ch1.match(/<img/g)).toHaveLength(1);
  expect(ch1).toContain('href="text/ch2.xhtml"');
  expect(ch1).toContain('href="ch1.xhtml"');
  expect(ch1).toContain('href="text/ch2.xhtml#note"'); // real anchors are kept
  const ch2 = strFromU8(out['OPS/text/ch2.xhtml']);
  expect(ch2.startsWith('<?xml version="1.0" encoding="utf-8"?>')).toBe(true);
  expect(ch2).toContain('href="../ch1.xhtml"');

  const pkg = strFromU8(out['OPS/book.opf']);
  expect(pkg).toMatch(/<dc:language>fr<\/dc:language>/);
  expect(pkg).not.toContain('gone.png');
  expect(pkg).not.toContain('idref="nope"');
  expect(pkg).toContain('idref="c2"');
  expect(strFromU8(out['META-INF/container.xml'])).toMatch(/^<\?xml version="1.0" encoding="utf-8"\?>/);
});

test('leaves a clean book alone apart from the archive order', async ({ page }) => {
  const decl = '<?xml version="1.0" encoding="UTF-8"?>';
  const files = {
    'mimetype': strToU8('application/epub+zip'),
    'META-INF/container.xml': strToU8(decl + '<container><rootfile full-path="OPS/book.opf"/></container>'),
    'OPS/book.opf': strToU8(decl + strFromU8(opf(
      '<item id="a" href="a.xhtml" media-type="application/xhtml+xml"/><item id="cv" href="c.jpg" media-type="image/jpeg" properties="cover-image"/>',
      '<itemref idref="a"/>', '<dc:language>en-GB</dc:language>'))),
    'OPS/a.xhtml': strToU8(decl + '<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Fine.</p></body></html>'),
    'OPS/c.jpg': new Uint8Array([0xff, 0xd8]),
  };
  await page.goto('/pdf/epub-cleaner/');
  await page.setInputFiles('[data-epub] input[type=file]', [book('clean.epub', files)]);
  await expect(page.getByText(/No problems found/)).toBeVisible();
  const out = unzipSync(new Uint8Array((await download(page, 0)).bytes));
  for (const [path, data] of Object.entries(files)) expect(out[path], path).toEqual(data);
});
