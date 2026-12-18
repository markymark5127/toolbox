import { PDFDocument } from 'pdf-lib';

/** Parses "1-3, 5, 8-" into zero-based page indexes (deduped, in order given). */
export function parseRanges(input: string, pageCount: number): number[] {
  const out: number[] = [];
  const seen = new Set<number>();
  const push = (n: number) => {
    if (n >= 1 && n <= pageCount && !seen.has(n)) {
      seen.add(n);
      out.push(n - 1);
    }
  };
  for (const raw of input.split(/[,;\s]+/)) {
    const part = raw.trim();
    if (!part) continue;
    const m = part.match(/^(\d*)\s*-\s*(\d*)$/);
    if (m) {
      const a = m[1] ? parseInt(m[1], 10) : 1;
      const b = m[2] ? parseInt(m[2], 10) : pageCount;
      const step = a <= b ? 1 : -1;
      for (let n = a; step > 0 ? n <= b : n >= b; n += step) push(n);
    } else if (/^\d+$/.test(part)) {
      push(parseInt(part, 10));
    } else {
      throw new Error(`“${part}” isn’t a page number or range.`);
    }
  }
  return out;
}

export async function loadPdf(bytes: ArrayBuffer | Uint8Array): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(bytes);
  } catch (e) {
    if (String(e).toLowerCase().includes('encrypt')) {
      throw new Error('This PDF is password-protected. Remove the password first.');
    }
    throw new Error('This file doesn’t look like a valid PDF.');
  }
}

export async function mergePdfs(docs: (ArrayBuffer | Uint8Array)[]): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  for (const bytes of docs) {
    const src = await loadPdf(bytes);
    const pages = await out.copyPages(src, src.getPageIndices());
    pages.forEach((p) => out.addPage(p));
  }
  return out.save();
}

export async function extractPages(bytes: ArrayBuffer | Uint8Array, indexes: number[]): Promise<Uint8Array> {
  const src = await loadPdf(bytes);
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, indexes);
  pages.forEach((p) => out.addPage(p));
  return out.save();
}

export async function pageCount(bytes: ArrayBuffer | Uint8Array): Promise<number> {
  return (await loadPdf(bytes)).getPageCount();
}
