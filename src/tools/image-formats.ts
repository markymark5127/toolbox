import type { Tool } from './types';

export interface FormatInfo {
  id: string;
  label: string;
  mime: string;
  ext: string;
  about: string;
  /** Can be produced in the browser. */
  output: boolean;
}

export const FORMATS: Record<string, FormatInfo> = {
  heic: {
    id: 'heic', label: 'HEIC', mime: 'image/heic', ext: 'heic', output: false,
    about: 'HEIC is the photo format iPhones use by default. It keeps files small, but many websites, Windows PCs and apps still can’t open it.',
  },
  jpg: {
    id: 'jpg', label: 'JPG', mime: 'image/jpeg', ext: 'jpg', output: true,
    about: 'JPG (JPEG) is the most widely supported photo format. It uses lossy compression, so files are small and open everywhere.',
  },
  png: {
    id: 'png', label: 'PNG', mime: 'image/png', ext: 'png', output: true,
    about: 'PNG is lossless and supports transparency, which makes it great for screenshots, logos and graphics — but photos come out larger than JPG.',
  },
  webp: {
    id: 'webp', label: 'WEBP', mime: 'image/webp', ext: 'webp', output: true,
    about: 'WEBP is a modern web format from Google. It’s smaller than JPG and PNG at the same quality, but some older apps and editors can’t open it.',
  },
  avif: {
    id: 'avif', label: 'AVIF', mime: 'image/avif', ext: 'avif', output: false,
    about: 'AVIF is a newer, highly compressed image format. Browsers support it, but many desktop apps and older devices don’t.',
  },
  gif: {
    id: 'gif', label: 'GIF', mime: 'image/gif', ext: 'gif', output: false,
    about: 'GIF is an old format limited to 256 colors. Converting takes the first frame of an animated GIF as a still image.',
  },
  bmp: {
    id: 'bmp', label: 'BMP', mime: 'image/bmp', ext: 'bmp', output: false,
    about: 'BMP is an old, uncompressed Windows format. Files are very large, so converting to PNG or JPG saves a lot of space.',
  },
  pdf: {
    id: 'pdf', label: 'PDF', mime: 'application/pdf', ext: 'pdf', output: true,
    about: 'PDF keeps your images in a document that’s easy to share, print, email or upload to forms. Multiple images become multiple pages.',
  },
};

/** Conversion pages to generate. Add a pair here to create a new page. */
export const PAIRS: [string, string][] = [
  ['heic', 'jpg'], ['heic', 'png'], ['heic', 'pdf'],
  ['webp', 'png'], ['webp', 'jpg'],
  ['png', 'jpg'], ['jpg', 'png'],
  ['png', 'webp'], ['jpg', 'webp'],
  ['jpg', 'pdf'], ['png', 'pdf'],
  ['avif', 'jpg'], ['avif', 'png'],
  ['gif', 'png'], ['bmp', 'png'],
];

export const pairTool = (from: string, to: string): Tool => {
  const f = FORMATS[from];
  const t = FORMATS[to];
  const slug = `${from}-to-${to}`;
  const toPdf = to === 'pdf';
  return {
    slug,
    category: 'image',
    name: `${f.label} to ${t.label}`,
    title: `${f.label} to ${t.label} Converter — Free, No Upload`,
    description: `Convert ${f.label} to ${t.label} free on your phone or computer. Batch convert${toPdf ? ' into one PDF' : ''}, no sign-up, and your photos never leave your device.`,
    lede: `Turn ${f.label} images into ${t.label}${toPdf ? ' documents' : ' files'} in seconds — right in your browser.`,
    emoji: toPdf ? '📄' : '🔄',
    kind: { type: 'image-convert', from, to },
    howTo: [
      `Tap “Choose images” and pick one or more ${f.label} files.`,
      toPdf ? 'Choose whether to make one PDF or one PDF per image.' : `Adjust quality if you like${to === 'png' ? ' (PNG is lossless)' : ''}.`,
      `Tap “Convert”, then save each ${t.label} or download them all as a ZIP.`,
    ],
    about: [
      f.about,
      t.about,
      'Everything happens on your device using your browser — nothing is uploaded to a server, so it’s private and works even on slow connections.',
    ],
    faq: [
      { q: `Is this ${f.label} to ${t.label} converter free?`, a: 'Yes. No account, no watermark and no limits beyond what your device can handle.' },
      { q: 'Are my photos uploaded anywhere?', a: 'No. The conversion runs in your browser, so your files never leave your phone or computer.' },
      { q: 'Can I convert several files at once?', a: `Yes. Select multiple ${f.label} files and ${toPdf ? 'combine them into one PDF or make one per image' : 'download them one by one or all together as a ZIP'}.` },
      ...(from === 'heic'
        ? [{ q: 'How do I stop my iPhone saving HEIC photos?', a: 'Go to Settings → Camera → Formats and choose “Most Compatible”. New photos will be saved as JPG.' }]
        : []),
    ],
    keywords: [from, to, 'convert', 'image', 'photo', f.label, t.label],
  };
};
