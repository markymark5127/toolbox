import { strToU8, unzipSync, zipSync, type Zippable } from 'fflate';

const entities: Record<string, number> = {
  nbsp: 160, copy: 169, reg: 174, hellip: 8230, mdash: 8212, ndash: 8211,
  lsquo: 8216, rsquo: 8217, ldquo: 8220, rdquo: 8221, bull: 8226,
};

export function repairXml(source: string) {
  // Leave literal ampersands in comments, processing instructions and CDATA alone.
  return source.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '')
    .replace(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|&([a-zA-Z]+);|&(?!#(?:\d+|x[\da-fA-F]+);|[\w.:-]+;)/g,
      (match, name) => match === '&' ? '&amp;' :
        name && Object.hasOwn(entities, name) ? `&#${entities[name]};` : match);
}

export function cleanEpub(input: Uint8Array) {
  let total = 0;
  const names = new Set<string>();
  const files = unzipSync(input, { filter({ name, originalSize }) {
    if (names.size >= 10000 || (total += originalSize) > 128 * 1024 ** 2)
      throw new Error('Book expands beyond 128 MiB or 10,000 entries.');
    if (!name || names.has(name) || /(^\/|\\|(?:^|\/)\.\.(?:\/|$))/.test(name) || name in Object.prototype || /^\d+$/.test(name))
      throw new Error('Unsafe or duplicate archive path.');
    names.add(name);
    return true;
  } });
  if (files['META-INF/encryption.xml'] || files['META-INF/signatures.xml'])
    throw new Error('Encrypted or signed EPUB. Use an unprotected copy.');

  const changes: string[] = [];
  const decoder = new TextDecoder('utf-8', { fatal: true });
  function parse(path: string) {
    if (!Object.hasOwn(files, path)) throw new Error('Missing file: ' + path);
    let source: string;
    try { source = decoder.decode(files[path]); }
    catch { throw new Error('Expected UTF-8 in ' + path); }
    if (/^<\?xml[^?]*encoding\s*=\s*["'](?!utf-?8["'])/i.test(source) || /<!ENTITY\s/i.test(source))
      throw new Error('Unsupported encoding or custom XML entities in ' + path);
    const fixed = repairXml(source);
    const doc = new DOMParser().parseFromString(fixed, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('Check XML markup in ' + path);
    let markers = 0;
    if (/data-amznremoved/i.test(fixed)) {
      for (const el of doc.querySelectorAll('*')) {
        for (const attr of Array.from(el.attributes)) {
          if (attr.name.toLowerCase() === 'data-amznremoved' && attr.value.trim().toLowerCase() === 'mobi7') {
            el.removeAttributeNode(attr);
            markers++;
          }
        }
      }
    }
    if (fixed !== source) changes.push('Repaired XML characters in ' + path);
    if (markers) changes.push(`Removed ${markers} mobi7 marker(s) in ${path}`);
    if (markers || fixed !== source)
      files[path] = strToU8(markers ? new XMLSerializer().serializeToString(doc) : fixed);
    return doc;
  }

  const container = 'META-INF/container.xml';
  const opf = parse(container).querySelector('rootfile')?.getAttribute('full-path');
  if (!opf) throw new Error('Missing package path in container.xml.');
  const book = parse(opf);
  const ids = new Set<string>();
  const chapters = new Set<string>();
  for (const item of book.querySelectorAll('manifest > item')) {
    const id = item.getAttribute('id');
    const href = item.getAttribute('href');
    if (!id || !href || ids.has(id)) throw new Error('Invalid manifest entry in ' + opf);
    ids.add(id);
    const url = new URL(href, new URL(opf, 'https://epub.invalid/'));
    if (url.origin !== 'https://epub.invalid') continue;
    const path = decodeURIComponent(url.pathname.slice(1));
    if (!Object.hasOwn(files, path)) throw new Error('Missing resource: ' + path);
    if (['application/xhtml+xml', 'application/x-dtbncx+xml', 'image/svg+xml'].includes(item.getAttribute('media-type') || ''))
      chapters.add(path);
  }
  const spine = book.querySelectorAll('spine > itemref');
  if (!spine.length || Array.from(spine).some(el => !ids.has(el.getAttribute('idref') || '')))
    throw new Error('Missing or broken reading order in ' + opf);
  for (const path of chapters) parse(path);

  const output: Zippable = { mimetype: [strToU8('application/epub+zip'), { level: 0 }] };
  for (const [path, data] of Object.entries(files)) {
    if (path !== 'mimetype') output[path] = data;
  }
  return { bytes: zipSync(output, { level: 4 }), changes };
}
