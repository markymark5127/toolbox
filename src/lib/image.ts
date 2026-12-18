// Browser-only image helpers. Everything runs locally; nothing is uploaded.

export type OutFormat = 'jpg' | 'png' | 'webp' | 'pdf';

export const MIME: Record<Exclude<OutFormat, 'pdf'>, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export const isHeic = (f: File) =>
  /image\/hei[cf]/i.test(f.type) || /\.(heic|heif)$/i.test(f.name);

export const baseName = (name: string) => name.replace(/\.[^.]+$/, '') || 'image';

export const humanSize = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1048576 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / 1048576).toFixed(1)} MB`;

/** Fit (w,h) inside a square of maxSide, never enlarging. */
export const fitSize = (w: number, h: number, maxSide?: number): [number, number] => {
  if (!maxSide || maxSide <= 0 || (w <= maxSide && h <= maxSide)) return [w, h];
  const s = maxSide / Math.max(w, h);
  return [Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s))];
};

async function heicToBlob(file: File): Promise<Blob> {
  const { default: heic2any } = await import('heic2any');
  const out = await heic2any({ blob: file, toType: 'image/png' });
  return Array.isArray(out) ? out[0] : out;
}

function loadViaImg(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This file could not be read as an image.'));
    };
    img.src = url;
  });
}

export async function decode(file: File): Promise<{ source: CanvasImageSource; width: number; height: number }> {
  let blob: Blob = file;
  if (isHeic(file)) {
    try {
      // Safari 17+ can decode HEIC natively; try that first (faster), fall back to the WASM decoder.
      const img = await loadViaImg(file);
      return { source: img, width: img.naturalWidth, height: img.naturalHeight };
    } catch {
      blob = await heicToBlob(file);
    }
  }
  if ('createImageBitmap' in window) {
    try {
      const bmp = await createImageBitmap(blob);
      return { source: bmp, width: bmp.width, height: bmp.height };
    } catch {
      /* fall through */
    }
  }
  const img = await loadViaImg(blob);
  return { source: img, width: img.naturalWidth, height: img.naturalHeight };
}

export interface EncodeOpts {
  format: Exclude<OutFormat, 'pdf'>;
  quality: number; // 0..1
  maxSide?: number;
}

export async function encode(
  src: { source: CanvasImageSource; width: number; height: number },
  opts: EncodeOpts,
): Promise<{ blob: Blob; width: number; height: number }> {
  const [w, h] = fitSize(src.width, src.height, opts.maxSide);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not create an image canvas.');
  if (opts.format === 'jpg') {
    // JPG has no transparency — use white instead of black.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src.source, 0, 0, w, h);
  const mime = MIME[opts.format];
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, mime, opts.quality));
  canvas.width = canvas.height = 0; // free memory on iOS
  if (!blob) throw new Error('Could not encode the image.');
  if (blob.type !== mime) {
    throw new Error(`Your browser can’t create ${opts.format.toUpperCase()} files. Try JPG or PNG instead.`);
  }
  return { blob, width: w, height: h };
}

export type PageSize = 'fit' | 'letter' | 'a4';
const PAGE: Record<Exclude<PageSize, 'fit'>, [number, number]> = { letter: [612, 792], a4: [595.28, 841.89] };

/** Builds a PDF with one image per page. Images should be JPG or PNG blobs. */
export async function imagesToPdf(images: { blob: Blob; width: number; height: number }[], size: PageSize): Promise<Blob> {
  const { PDFDocument } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  for (const im of images) {
    const bytes = new Uint8Array(await im.blob.arrayBuffer());
    const embedded = im.blob.type === 'image/png' ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
    if (size === 'fit') {
      const w = im.width * 0.75; // px → pt at 96 dpi
      const h = im.height * 0.75;
      const page = doc.addPage([w, h]);
      page.drawImage(embedded, { x: 0, y: 0, width: w, height: h });
    } else {
      let [pw, ph] = PAGE[size];
      if (im.width > im.height) [pw, ph] = [ph, pw]; // landscape page for landscape photos
      const margin = 24;
      const s = Math.min((pw - margin * 2) / im.width, (ph - margin * 2) / im.height);
      const w = im.width * s;
      const h = im.height * s;
      const page = doc.addPage([pw, ph]);
      page.drawImage(embedded, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
    }
  }
  const bytes = await doc.save();
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}
