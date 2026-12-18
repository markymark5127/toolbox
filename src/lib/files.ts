// Shared helpers for tools that produce files.
import type { Zippable } from 'fflate';

export interface OutFile {
  name: string;
  blob: Blob;
}

export function saveBlob(file: OutFile) {
  const url = URL.createObjectURL(file.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

/** Uses the phone's share sheet when available (lets iPhone users "Save Image" to Photos). */
export async function shareFiles(files: OutFile[]): Promise<boolean> {
  const list = files.map((f) => new File([f.blob], f.name, { type: f.blob.type }));
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (!nav.share || !nav.canShare?.({ files: list })) return false;
  try {
    await nav.share({ files: list });
  } catch {
    /* user cancelled */
  }
  return true;
}

export const canShareFiles = () => {
  try {
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    return !!nav.canShare?.({ files: [new File([''], 'x.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
};

export async function zipFiles(files: OutFile[]): Promise<Blob> {
  const { zipSync } = await import('fflate');
  const entries: Zippable = {};
  const used = new Set<string>();
  for (const f of files) {
    let name = f.name;
    let i = 2;
    while (used.has(name)) name = f.name.replace(/(\.[^.]+)?$/, ` (${i++})$1`);
    used.add(name);
    entries[name] = [new Uint8Array(await f.blob.arrayBuffer()), { level: 0 }];
  }
  return new Blob([zipSync(entries) as BlobPart], { type: 'application/zip' });
}

/** Wires a drop zone + hidden file input. Calls onFiles with the chosen files. */
export function bindDrop(zone: HTMLElement, input: HTMLInputElement, onFiles: (files: File[]) => void) {
  input.addEventListener('change', () => {
    if (input.files?.length) onFiles(Array.from(input.files));
    input.value = '';
  });
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('over');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('over'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('over');
    const files = Array.from(e.dataTransfer?.files ?? []);
    if (files.length) onFiles(files);
  });
}

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
