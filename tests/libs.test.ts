import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { extractPages, mergePdfs, pageCount, parseRanges } from '../src/lib/pdf';
import { b64decode, b64encode, decodeJwt, formatJson } from '../src/lib/dev';
import { fitSize } from '../src/lib/image';

const makePdf = async (pages: number) => {
  const d = await PDFDocument.create();
  for (let i = 0; i < pages; i++) d.addPage([200 + i, 200]);
  return d.save();
};

describe('pdf', () => {
  it('parses ranges', () => {
    expect(parseRanges('1-3, 5', 10)).toEqual([0, 1, 2, 4]);
    expect(parseRanges('8-', 10)).toEqual([7, 8, 9]);
    expect(parseRanges('3-1', 5)).toEqual([2, 1, 0]);
    expect(parseRanges('2, 2, 99', 5)).toEqual([1]);
    expect(() => parseRanges('abc', 5)).toThrow();
  });
  it('merges and splits', async () => {
    const merged = await mergePdfs([await makePdf(2), await makePdf(3)]);
    expect(await pageCount(merged)).toBe(5);
    const part = await extractPages(merged, [0, 4]);
    expect(await pageCount(part)).toBe(2);
  });
  it('rejects non-PDFs', async () => {
    await expect(pageCount(new TextEncoder().encode('hello'))).rejects.toThrow(/valid PDF/);
  });
});

describe('dev', () => {
  it('formats and minifies JSON', () => {
    expect(formatJson('{"a":1}')).toEqual({ ok: true, text: '{\n  "a": 1\n}' });
    expect(formatJson('{ "a" : 1 }', 'min')).toEqual({ ok: true, text: '{"a":1}' });
    const bad = formatJson('{\n  "a": 1,\n}');
    expect(bad.ok).toBe(false);
  });
  it('base64 round-trips UTF-8 and URL-safe', () => {
    const s = 'héllo 👋 world?>>';
    expect(b64decode(b64encode(s))).toBe(s);
    const u = b64encode(s, true);
    expect(u).not.toMatch(/[+/=]/);
    expect(b64decode(u)).toBe(s);
    expect(() => b64decode('***')).toThrow();
  });
  it('decodes JWTs', () => {
    const part = (o: object) => b64encode(JSON.stringify(o), true);
    const tok = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: '1', exp: 1000 })}.sig`;
    const d = decodeJwt(`Bearer ${tok}`, 2000);
    expect(d.header.alg).toBe('HS256');
    expect(d.payload.sub).toBe('1');
    expect(d.expired).toBe(true);
    expect(() => decodeJwt('nope')).toThrow();
  });
});

describe('image', () => {
  it('fits without enlarging', () => {
    expect(fitSize(4000, 3000, 1000)).toEqual([1000, 750]);
    expect(fitSize(500, 400, 1000)).toEqual([500, 400]);
    expect(fitSize(3000, 4000)).toEqual([3000, 4000]);
  });
});
