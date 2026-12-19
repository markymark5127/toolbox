import { describe, expect, it } from 'vitest';
import { strToU8 } from 'fflate';
import {
  ADOBE_FONT, IDPF_FONT, decodeText, deobfuscateFont, fontKey, languageProblem, repairXml, withUtf8Declaration,
} from '../src/lib/epub';

const noHtml = () => null;

describe('repairXml', () => {
  it('repairs control codes and entities without double escaping', () => {
    const source = 'A\x01 & B&nbsp;&amp;&#123;&#xAB;<![CDATA[&]]><!-- & -->';
    const fixed = 'A &amp; B&#160;&amp;&#123;&#xAB;<![CDATA[&]]><!-- & -->';
    expect(repairXml(source, noHtml)).toBe(fixed);
    expect(repairXml(fixed, noHtml)).toBe(fixed);
  });

  it('turns HTML entities (including ones with digits) into numeric references', () => {
    expect(repairXml('caf&eacute; &frac12; &trade; &hellip;', noHtml)).toBe('caf&#233; &#189; &#8482; &#8230;');
  });

  it('leaves the five XML entities alone', () => {
    const s = '&amp;&lt;&gt;&quot;&apos;';
    expect(repairXml(s, noHtml)).toBe(s);
  });

  it('uses the HTML decoder for rarer entities, and escapes unknown ones so they show as text', () => {
    const decode = (name: string) => (name === 'starf' ? '★' : null);
    expect(repairXml('&starf; &madeup;', decode)).toBe('&#9733; &amp;madeup;');
  });

  it('drops numeric references to characters XML forbids', () => {
    expect(repairXml('a&#0;b&#x1F;c&#65;&#1114112;', noHtml)).toBe('abc&#65;');
  });
});

describe('withUtf8Declaration', () => {
  it('adds a declaration when there is none', () => {
    expect(withUtf8Declaration('<html/>')).toBe('<?xml version="1.0" encoding="utf-8"?>\n<html/>');
  });
  it('corrects a wrong or missing encoding but keeps version and standalone', () => {
    expect(withUtf8Declaration('<?xml version="1.1" standalone="yes"?><a/>'))
      .toBe('<?xml version="1.1" encoding="utf-8" standalone="yes"?><a/>');
    expect(withUtf8Declaration("<?xml version='1.0' encoding='ISO-8859-1'?><a/>"))
      .toBe('<?xml version="1.0" encoding="utf-8"?><a/>');
  });
});

describe('decodeText', () => {
  it('reads UTF-8 with or without a BOM', () => {
    expect(decodeText(strToU8('é')).text).toBe('é');
    expect(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x61]))).toEqual({ text: 'a', encoding: 'utf-8', bom: true });
  });
  it('honours a declared legacy encoding', () => {
    const bytes = new Uint8Array([...strToU8('<?xml version="1.0" encoding="iso-8859-1"?><p>'), 0xe9, ...strToU8('</p>')]);
    const out = decodeText(bytes);
    expect(out.text).toContain('<p>é</p>');
    expect(out.encoding).toBe('iso-8859-1');
  });
  it('falls back to Windows-1252 for undeclared non-UTF-8 text (curly quotes 0x93/0x94)', () => {
    const out = decodeText(new Uint8Array([0x93, 0x48, 0x69, 0x94]));
    expect(out).toMatchObject({ text: '“Hi”', encoding: 'windows-1252' });
  });
  it('reads UTF-16 with a BOM', () => {
    expect(decodeText(new Uint8Array([0xff, 0xfe, 0x41, 0x00])).text).toBe('A');
  });
});

describe('languageProblem', () => {
  it('accepts real language tags', () => {
    for (const ok of ['en', 'en-US', 'zh-Hant-TW', 'fil']) expect(languageProblem(ok)).toBeNull();
  });
  it('flags missing and junk values that Send to Kindle rejects', () => {
    expect(languageProblem(undefined)).toBe('missing');
    expect(languageProblem('  ')).toBe('missing');
    for (const bad of ['eee', 'und', 'English', 'e', 'en_US']) expect(languageProblem(bad)).toBe('invalid');
  });
});

describe('font obfuscation', () => {
  it('builds the IDPF key as SHA-1 of the identifier with whitespace removed', async () => {
    // SHA-1("abc") = a9993e364706816aba3e25717850c26c9cd0d89d
    const key = await fontKey(IDPF_FONT, ' a b\nc ');
    expect(Buffer.from(key).toString('hex')).toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
  });

  it('builds the Adobe key from the UUID bytes', async () => {
    const key = await fontKey(ADOBE_FONT, 'urn:uuid:00112233-4455-6677-8899-aabbccddeeff');
    expect(Buffer.from(key).toString('hex')).toBe('00112233445566778899aabbccddeeff');
  });

  it('XORs only the first 1040 (IDPF) or 1024 (Adobe) bytes and round-trips', async () => {
    const font = new Uint8Array(2000).map((_, i) => i % 251);
    const key = await fontKey(IDPF_FONT, 'abc');
    const hidden = deobfuscateFont(font, IDPF_FONT, key);
    expect(hidden[0]).toBe(font[0] ^ 0xa9);
    expect(hidden[1039]).toBe(font[1039] ^ key[1039 % 20]);
    expect(hidden[1040]).toBe(font[1040]);
    expect(deobfuscateFont(hidden, IDPF_FONT, key)).toEqual(font);
    const adobe = deobfuscateFont(font, ADOBE_FONT, new Uint8Array(16).fill(0xff));
    expect(adobe[1023]).toBe(font[1023] ^ 0xff);
    expect(adobe[1024]).toBe(font[1024]);
  });
});
