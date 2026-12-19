import { strToU8, unzipSync, zipSync, type Zippable } from 'fflate';

/*
 * EPUB cleaner for Send to Kindle.
 *
 * Pure text helpers (repairXml, decodeText, withUtf8Declaration, languageProblem,
 * deobfuscateFont, fontKey) run anywhere and are unit-tested in Node.
 * cleanEpub needs DOMParser/XMLSerializer, so it runs in the browser (covered by e2e).
 */

const MAX_ENTRIES = 10000;
const MAX_UNPACKED = 128 * 1024 ** 2;

const XML_PREDEFINED = new Set(['amp', 'lt', 'gt', 'quot', 'apos']);
/** Common HTML entities, so repairs work even where no HTML parser is available. */
const COMMON_ENTITIES: Record<string, number> = {
  nbsp: 160, iexcl: 161, cent: 162, pound: 163, yen: 165, sect: 167, copy: 169, laquo: 171,
  reg: 174, deg: 176, plusmn: 177, sup2: 178, sup3: 179, acute: 180, micro: 181, para: 182,
  middot: 183, sup1: 185, raquo: 187, frac14: 188, frac12: 189, frac34: 190, iquest: 191,
  Agrave: 192, Aacute: 193, Acirc: 194, Atilde: 195, Auml: 196, Aring: 197, AElig: 198,
  Ccedil: 199, Egrave: 200, Eacute: 201, Ecirc: 202, Euml: 203, Iacute: 205, Ntilde: 209,
  Oacute: 211, Ouml: 214, times: 215, Oslash: 216, Uacute: 218, Uuml: 220, szlig: 223,
  agrave: 224, aacute: 225, acirc: 226, atilde: 227, auml: 228, aring: 229, aelig: 230,
  ccedil: 231, egrave: 232, eacute: 233, ecirc: 234, euml: 235, igrave: 236, iacute: 237,
  icirc: 238, iuml: 239, ntilde: 241, ograve: 242, oacute: 243, ocirc: 244, otilde: 245,
  ouml: 246, divide: 247, oslash: 248, ugrave: 249, uacute: 250, ucirc: 251, uuml: 252,
  yuml: 255, OElig: 338, oelig: 339, Scaron: 352, scaron: 353, fnof: 402, circ: 710,
  ensp: 8194, emsp: 8195, thinsp: 8201, zwnj: 8204, zwj: 8205, ndash: 8211, mdash: 8212,
  lsquo: 8216, rsquo: 8217, sbquo: 8218, ldquo: 8220, rdquo: 8221, bdquo: 8222,
  dagger: 8224, Dagger: 8225, bull: 8226, hellip: 8230, permil: 8240, prime: 8242,
  Prime: 8243, lsaquo: 8249, rsaquo: 8250, euro: 8364, trade: 8482, larr: 8592,
  rarr: 8594, minus: 8722, infin: 8734, ne: 8800, le: 8804, ge: 8805,
};

export type EntityDecoder = (name: string) => string | null;

/** Uses the browser's HTML parser for the full list of ~2,200 named entities. */
export const browserEntityDecoder: EntityDecoder = (name) => {
  if (typeof DOMParser === 'undefined') return null;
  const text = new DOMParser().parseFromString(`&${name};`, 'text/html').body.textContent ?? '';
  return text && text !== `&${name};` ? text : null;
};

const validCodePoint = (n: number) =>
  n === 0x9 || n === 0xa || n === 0xd || (n >= 0x20 && n <= 0xd7ff) ||
  (n >= 0xe000 && n <= 0xfffd) || (n >= 0x10000 && n <= 0x10ffff);

const charRefs = (text: string) => Array.from(text, (c) => `&#${c.codePointAt(0)};`).join('');

/**
 * Makes text well-formed XML without touching comments, CDATA or processing instructions:
 * strips control characters, turns HTML named entities into numeric ones, escapes stray
 * ampersands and drops numeric references to characters XML forbids.
 */
export function repairXml(source: string, decode: EntityDecoder = browserEntityDecoder) {
  return source
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '')
    .replace(
      /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|&#(\d+);|&#[xX]([\da-fA-F]+);|&([a-zA-Z][a-zA-Z0-9]*);|&/g,
      (match, dec?: string, hex?: string, name?: string) => {
        if (dec !== undefined || hex !== undefined) {
          const n = dec !== undefined ? Number(dec) : parseInt(hex!, 16);
          return validCodePoint(n) ? match : '';
        }
        if (name !== undefined) {
          if (XML_PREDEFINED.has(name)) return match;
          if (Object.hasOwn(COMMON_ENTITIES, name)) return `&#${COMMON_ENTITIES[name]};`;
          const text = decode(name);
          return text ? charRefs(text) : '&amp;' + name + ';';
        }
        return match === '&' ? '&amp;' : match;
      },
    );
}

const DECLARATION = /^<\?xml\b[^?]*\?>/;

/** Adds or corrects the XML declaration so Send to Kindle reads the file as UTF-8. */
export function withUtf8Declaration(source: string) {
  const match = source.match(DECLARATION);
  if (!match) return '<?xml version="1.0" encoding="utf-8"?>\n' + source;
  const version = match[0].match(/version\s*=\s*["']([^"']+)["']/)?.[1] ?? '1.0';
  const standalone = match[0].match(/standalone\s*=\s*["'](yes|no)["']/)?.[1];
  const fixed = `<?xml version="${version}" encoding="utf-8"${standalone ? ` standalone="${standalone}"` : ''}?>`;
  return fixed + source.slice(match[0].length);
}

/** Decodes a text file whatever its encoding. Returns the text and the encoding it came from. */
export function decodeText(bytes: Uint8Array) {
  let encoding = 'utf-8';
  let start = 0;
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) start = 3;
  else if (bytes[0] === 0xfe && bytes[1] === 0xff) { encoding = 'utf-16be'; start = 2; }
  else if (bytes[0] === 0xff && bytes[1] === 0xfe) { encoding = 'utf-16le'; start = 2; }
  const body = bytes.subarray(start);
  if (encoding === 'utf-8') {
    const head = new TextDecoder('latin1').decode(body.subarray(0, 200));
    const declared = head.match(/^\s*<\?xml[^?]*encoding\s*=\s*["']([\w.:-]+)["']/i)?.[1].toLowerCase();
    if (declared && !/^utf-?8$/.test(declared) && !/^utf-?16/.test(declared)) encoding = declared;
  }
  if (encoding === 'utf-8') {
    try {
      return { text: new TextDecoder('utf-8', { fatal: true }).decode(body), encoding, bom: start > 0 };
    } catch {
      // Undeclared legacy text. Windows-1252 is what nearly every such ebook really is.
      encoding = 'windows-1252';
    }
  }
  let decoder: TextDecoder;
  try { decoder = new TextDecoder(encoding); }
  catch { throw new Error(`Unsupported text encoding "${encoding}"`); }
  return { text: decoder.decode(body), encoding, bom: start > 0 };
}

/**
 * Checks a dc:language value. Send to Kindle rejects books with a missing or invalid
 * language (error E999). Returns a reason, or null when the value looks usable.
 */
export function languageProblem(value: string | null | undefined) {
  const code = (value ?? '').trim();
  if (!code) return 'missing';
  if (!/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{1,8})*$/.test(code)) return 'invalid';
  const primary = code.split('-')[0].toLowerCase();
  if (['und', 'mul', 'zxx', 'mis'].includes(primary) || /^(.)\1\1$/.test(primary)) return 'invalid';
  return null;
}

export const IDPF_FONT = 'http://www.idpf.org/2008/embedding';
export const ADOBE_FONT = 'http://ns.adobe.com/pdf/enc#RC';

/** Builds the key EPUB readers use to hide (obfuscate, not encrypt) embedded fonts. */
export async function fontKey(algorithm: string, identifier: string) {
  if (algorithm === IDPF_FONT) {
    const id = identifier.replace(/[\u0020\u0009\u000d\u000a]/g, '');
    return new Uint8Array(await crypto.subtle.digest('SHA-1', strToU8(id)));
  }
  const hex = identifier.replace(/^urn:uuid:/i, '').replace(/[^\da-fA-F]/g, '');
  if (hex.length !== 32) throw new Error('Font key needs a UUID identifier.');
  return Uint8Array.from(hex.match(/../g)!, (b) => parseInt(b, 16));
}

/** XOR is its own inverse, so this both hides and restores a font. */
export function deobfuscateFont(data: Uint8Array, algorithm: string, key: Uint8Array) {
  const out = data.slice();
  const length = Math.min(out.length, algorithm === IDPF_FONT ? 1040 : 1024);
  for (let i = 0; i < length; i++) out[i] ^= key[i % key.length];
  return out;
}

export interface CleanOptions {
  /** Language written into books whose dc:language is missing or invalid. */
  language?: string;
}

export interface CleanResult {
  bytes: Uint8Array;
  changes: string[];
  warnings: string[];
}

const OPF_NS = 'http://www.idpf.org/2007/opf';
const DC_NS = 'http://purl.org/dc/elements/1.1/';
const ENC_NS = 'http://www.w3.org/2001/04/xmlenc#';
const MARKUP_TYPES = ['application/xhtml+xml', 'application/x-dtbncx+xml', 'image/svg+xml'];
const JUNK = /(^|\/)(__MACOSX\/|\.DS_Store$|Thumbs\.db$|desktop\.ini$)/i;

/** Resolves an href inside the archive. Returns null for links that leave the book. */
function resolve(from: string, href: string) {
  try {
    const url = new URL(href, new URL(from, 'https://epub.invalid/'));
    if (url.origin !== 'https://epub.invalid') return null;
    return { path: decodeURIComponent(url.pathname.slice(1)), hash: decodeURIComponent(url.hash.slice(1)) };
  } catch {
    return null;
  }
}

export async function cleanEpub(input: Uint8Array, options: CleanOptions = {}): Promise<CleanResult> {
  let total = 0;
  const names = new Set<string>();
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(input, {
      filter({ name, originalSize }) {
        if (names.size >= MAX_ENTRIES || (total += originalSize) > MAX_UNPACKED)
          throw new Error('Book expands beyond 128 MiB or 10,000 entries.');
        if (name.endsWith('/')) return false; // directory entries carry no data
        if (!name || names.has(name) || /(^\/|\\|(?:^|\/)\.\.(?:\/|$))/.test(name) || name in Object.prototype || /^\d+$/.test(name))
          throw new Error('Unsafe or duplicate archive path.');
        names.add(name);
        return true;
      },
    });
  } catch (error) {
    if (error instanceof Error && /128 MiB|Unsafe/.test(error.message)) throw error;
    throw new Error('Not a readable EPUB (ZIP) file.');
  }

  const changes: string[] = [];
  const warnings: string[] = [];
  const counts = new Map<string, number>();
  const count = (label: string, n = 1) => counts.set(label, (counts.get(label) ?? 0) + n);

  const junk = Object.keys(files).filter((p) => JUNK.test(p));
  for (const p of junk) delete files[p];
  if (junk.length) changes.push(`Removed ${junk.length} stray system file(s) such as .DS_Store or __MACOSX`);

  if (files['META-INF/signatures.xml']) {
    delete files['META-INF/signatures.xml'];
    changes.push('Removed digital signature file (signatures break once a book is repaired)');
  }

  // ---- Text and XML handling ----
  /** text: repaired source; declared: the original already said it was UTF-8. */
  type Doc = { path: string; doc: Document; dirty: boolean; text: string; declared: boolean };
  const docs = new Map<string, Doc>();

  function load(path: string): Doc {
    const cached = docs.get(path);
    if (cached) return cached;
    if (!Object.hasOwn(files, path)) throw new Error('Missing file: ' + path);
    const decoded = decodeText(files[path]);
    let source = decoded.text;
    if (decoded.encoding !== 'utf-8') count(`Converted ${decoded.encoding.toUpperCase()} text to UTF-8`);
    if (/<!ENTITY\s/i.test(source)) throw new Error('Custom XML entities are not supported in ' + path);
    const repaired = repairXml(source);
    if (repaired !== source) count('Repaired invalid characters, entities or ampersands');
    source = repaired;
    const doc = new DOMParser().parseFromString(source, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('Check XML markup in ' + path);
    const declared = decoded.encoding === 'utf-8' && /^\s*<\?xml[^?]*encoding\s*=\s*["']utf-?8["']/i.test(decoded.text);
    const entry: Doc = { path, doc, dirty: decoded.encoding !== 'utf-8' || repaired !== decoded.text, text: source, declared };
    docs.set(path, entry);
    return entry;
  }

  // ---- Encryption: allow font obfuscation, refuse real DRM ----
  const encryption = files['META-INF/encryption.xml'];
  const obfuscated: { path: string; algorithm: string }[] = [];
  if (encryption) {
    const enc = load('META-INF/encryption.xml').doc;
    const items = Array.from(enc.getElementsByTagNameNS(ENC_NS, 'EncryptedData'));
    for (const item of items) {
      const algorithm = item.getElementsByTagNameNS(ENC_NS, 'EncryptionMethod')[0]?.getAttribute('Algorithm') ?? '';
      const uri = item.getElementsByTagNameNS(ENC_NS, 'CipherReference')[0]?.getAttribute('URI') ?? '';
      if (algorithm !== IDPF_FONT && algorithm !== ADOBE_FONT)
        throw new Error('This book is DRM-protected. Only DRM-free books can be repaired.');
      const target = resolve('', uri);
      if (target && Object.hasOwn(files, target.path)) obfuscated.push({ path: target.path, algorithm });
    }
    docs.delete('META-INF/encryption.xml');
  }

  // ---- Package document ----
  const container = load('META-INF/container.xml');
  const opfPath = container.doc.getElementsByTagName('rootfile')[0]?.getAttribute('full-path');
  if (!opfPath) throw new Error('Missing package path in container.xml.');
  const pkg = load(opfPath);
  const book = pkg.doc;
  const opfEl = (name: string) => book.getElementsByTagNameNS(OPF_NS, name)[0] ?? book.getElementsByTagName(name)[0];
  const metadata = opfEl('metadata');
  const manifest = opfEl('manifest');
  const spine = opfEl('spine');
  if (!manifest || !spine) throw new Error('Missing manifest or reading order in ' + opfPath);

  // Fonts: restore obfuscated fonts so the book no longer needs encryption.xml.
  if (encryption) {
    const uidRef = book.documentElement.getAttribute('unique-identifier');
    const ids = Array.from(book.getElementsByTagNameNS(DC_NS, 'identifier'));
    const uid = (ids.find((el) => el.getAttribute('id') === uidRef) ?? ids[0])?.textContent?.trim() ?? '';
    for (const { path, algorithm } of obfuscated) {
      let key: Uint8Array;
      if (algorithm === ADOBE_FONT) {
        const uuid = ids.map((el) => el.textContent?.trim() ?? '').find((v) => /^urn:uuid:/i.test(v)) ?? uid;
        key = await fontKey(algorithm, uuid);
      } else {
        key = await fontKey(algorithm, uid);
      }
      files[path] = deobfuscateFont(files[path], algorithm, key);
    }
    delete files['META-INF/encryption.xml'];
    changes.push(obfuscated.length
      ? `Restored ${obfuscated.length} obfuscated font(s) and removed encryption.xml`
      : 'Removed an empty encryption.xml');
  }

  // Language: Send to Kindle fails with E999 when it is missing or invalid.
  if (metadata) {
    const langs = Array.from(book.getElementsByTagNameNS(DC_NS, 'language'));
    const fallback = options.language || 'en';
    const was = langs[0]?.textContent?.trim() ?? '';
    const problem = languageProblem(was);
    if (problem) {
      if (langs[0]) langs[0].textContent = fallback;
      else {
        const prefix = metadata.lookupPrefix(DC_NS) ?? 'dc';
        const el = book.createElementNS(DC_NS, `${prefix}:language`);
        el.textContent = fallback;
        metadata.appendChild(el);
      }
      pkg.dirty = true;
      changes.push(`Set book language to "${fallback}" (it was ${problem === 'missing' ? 'missing' : `"${was}"`})`);
    }
  } else {
    warnings.push('The package has no metadata section. Send to Kindle may reject it.');
  }

  // Manifest: drop entries for files that are not in the book (unless they are chapters).
  const spineRefs = Array.from(spine.children).filter((el) => el.localName === 'itemref');
  const spineIds = new Set(spineRefs.map((el) => el.getAttribute('idref') ?? ''));
  const ids = new Map<string, string>();
  const markup = new Set<string>();
  for (const item of Array.from(manifest.children).filter((el) => el.localName === 'item')) {
    const id = item.getAttribute('id');
    const href = item.getAttribute('href');
    if (!id || !href) { item.remove(); pkg.dirty = true; count('Removed broken manifest entries'); continue; }
    if (ids.has(id)) throw new Error(`Duplicate manifest id "${id}" in ${opfPath}`);
    const target = resolve(opfPath, href);
    if (!target) { ids.set(id, ''); continue; } // remote resource
    if (!Object.hasOwn(files, target.path)) {
      if (spineIds.has(id)) throw new Error('Missing chapter file: ' + target.path);
      item.remove();
      pkg.dirty = true;
      count('Removed manifest entries for missing files');
      continue;
    }
    ids.set(id, target.path);
    if (MARKUP_TYPES.includes(item.getAttribute('media-type') ?? '')) markup.add(target.path);
  }

  // Spine: drop references to items that do not exist, keep the rest.
  for (const ref of spineRefs) {
    if (!ids.has(ref.getAttribute('idref') ?? '')) {
      ref.remove();
      pkg.dirty = true;
      count('Removed broken reading-order entries');
    }
  }
  if (!Array.from(spine.children).some((el) => el.localName === 'itemref'))
    throw new Error('The book has no readable chapters in ' + opfPath);
  const toc = spine.getAttribute('toc');
  if (toc && !ids.has(toc)) { spine.removeAttribute('toc'); pkg.dirty = true; count('Removed a broken table-of-contents reference'); }

  // ---- Chapters ----
  for (const path of markup) load(path);
  const bodyIds = new Map<string, string>();
  for (const path of markup) {
    const body = docs.get(path)!.doc.getElementsByTagName('body')[0];
    const id = body?.getAttribute('id');
    if (id) bodyIds.set(path, id);
  }

  for (const path of markup) {
    const entry = docs.get(path)!;
    const { doc } = entry;

    // Legacy Amazon markers left behind by old conversions.
    for (const el of Array.from(doc.getElementsByTagName('*'))) {
      for (const attr of Array.from(el.attributes)) {
        if (attr.name.toLowerCase() === 'data-amznremoved' && attr.value.trim().toLowerCase() === 'mobi7') {
          el.removeAttributeNode(attr);
          entry.dirty = true;
          count('Removed mobi7 markers');
        }
      }
    }

    // Images with no source (or a source that is not in the book) make Send to Kindle fail.
    for (const img of Array.from(doc.getElementsByTagName('img'))) {
      const src = img.getAttribute('src')?.trim();
      const target = src ? resolve(path, src) : null;
      if (!src || (target && !Object.hasOwn(files, target.path))) {
        img.remove();
        entry.dirty = true;
        count('Removed images with a missing source');
      }
    }

    // Links to a chapter's <body id> show up as broken links on Kindle; link to the file instead.
    const links: [Element, string][] = [
      ...Array.from(doc.getElementsByTagName('a')).map((el) => [el, 'href'] as [Element, string]),
      ...Array.from(doc.getElementsByTagName('content')).map((el) => [el, 'src'] as [Element, string]),
    ];
    for (const [el, attr] of links) {
      const href = el.getAttribute(attr);
      if (!href || !href.includes('#')) continue;
      const target = resolve(path, href);
      if (!target || !target.hash || bodyIds.get(target.path) !== target.hash) continue;
      const base = href.slice(0, href.indexOf('#'));
      el.setAttribute(attr, base || path.slice(path.lastIndexOf('/') + 1));
      entry.dirty = true;
      count('Fixed links that pointed at a chapter body');
    }
  }

  // ---- Write everything back as UTF-8 with an explicit declaration ----
  for (const entry of docs.values()) {
    if (!entry.declared) count('Added UTF-8 encoding declarations (stops garbled accents and quotes)');
    if (!entry.dirty && entry.declared) continue; // already fine: keep the original bytes
    const text = entry.dirty ? new XMLSerializer().serializeToString(entry.doc) : entry.text;
    files[entry.path] = strToU8(withUtf8Declaration(text.trimStart()));
  }

  for (const [label, n] of counts) changes.push(`${label}: ${n}`);

  // ---- Final checks that are worth a warning but not a repair ----
  const coverMeta = metadata && Array.from(metadata.getElementsByTagName('meta')).some((m) => m.getAttribute('name') === 'cover');
  const coverProp = Array.from(manifest.children).some((el) => /\bcover-image\b/.test(el.getAttribute('properties') ?? ''));
  if (!coverMeta && !coverProp) warnings.push('No cover image is declared. Kindle will show a plain cover.');
  if (input.length > 50 * 1024 ** 2)
    warnings.push('Over 50 MB: too large to email to Kindle. Use the Send to Kindle app or website instead.');

  const output: Zippable = { mimetype: [strToU8('application/epub+zip'), { level: 0 }] };
  for (const [path, data] of Object.entries(files)) {
    if (path !== 'mimetype') output[path] = data;
  }
  return { bytes: zipSync(output, { level: 6 }), changes, warnings };
}
