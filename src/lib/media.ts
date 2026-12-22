// Audio/video conversion and trimming, entirely in the browser.
// Uses Mediabunny (WebCodecs) — small, no 30 MB ffmpeg.wasm download, no server.
// Mediabunny itself is only import()-ed when a conversion starts.

export type MediaTarget = 'mp3' | 'wav' | 'm4a' | 'mp4' | 'webm' | 'mov' | 'same';

export interface TargetInfo {
  ext: string;
  label: string;
  audioOnly: boolean;
}

export const TARGETS: Record<Exclude<MediaTarget, 'same'>, TargetInfo> = {
  mp3: { ext: 'mp3', label: 'MP3 (audio, plays everywhere)', audioOnly: true },
  wav: { ext: 'wav', label: 'WAV (audio, uncompressed)', audioOnly: true },
  m4a: { ext: 'm4a', label: 'M4A (AAC audio, smaller)', audioOnly: true },
  mp4: { ext: 'mp4', label: 'MP4 (H.264, plays everywhere)', audioOnly: false },
  webm: { ext: 'webm', label: 'WebM (VP9, for websites)', audioOnly: false },
  mov: { ext: 'mov', label: 'MOV (QuickTime)', audioOnly: false },
};

/**
 * Parses "90", "1:30", "1:30.5" or "1:02:03" into seconds.
 * Returns null for anything that isn't a valid time.
 */
export function parseTime(text: string): number | null {
  const s = text.trim();
  if (!s) return null;
  if (!/^\d+(:\d{1,2})?(:\d{1,2})?(\.\d+)?$/.test(s)) return null;
  const [main, frac] = s.split('.');
  const parts = main.split(':').map(Number);
  if (parts.slice(1).some((p) => p >= 60)) return null;
  let secs = 0;
  for (const p of parts) secs = secs * 60 + p;
  return frac ? secs + Number(`0.${frac}`) : secs;
}

/** 83.25 → "1:23.3", 3725 → "1:02:05". Tenths only when needed. */
export function formatTime(seconds: number): string {
  const tenths = Math.round(Math.max(0, seconds) * 10);
  const whole = Math.floor(tenths / 10);
  const t = tenths % 10;
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const sec = whole % 60;
  const ss = String(sec).padStart(2, '0');
  const base = h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
  return t ? `${base}.${t}` : base;
}

export type RangeCheck = { ok: true; start: number; end: number } | { ok: false; error: string };

/** Validates a start/end pair (as typed) against the file's duration. Blank start = 0, blank end = duration. */
export function checkRange(startText: string, endText: string, duration: number): RangeCheck {
  const start = startText.trim() ? parseTime(startText) : 0;
  const end = endText.trim() ? parseTime(endText) : duration;
  if (start === null) return { ok: false, error: 'Start time should look like 1:23 or 83.' };
  if (end === null) return { ok: false, error: 'End time should look like 1:23 or 83.' };
  if (start >= duration) return { ok: false, error: `Start must be before the end of the file (${formatTime(duration)}).` };
  if (end <= start) return { ok: false, error: 'End must be after start.' };
  return { ok: true, start, end: Math.min(end, duration) };
}

/** Container extension to keep when trimming without changing format. */
export function sameFormatExt(formatName: string, fileName: string): string | null {
  const byName: Record<string, string> = {
    MP4: 'mp4',
    'QuickTime File Format': 'mov',
    WebM: 'webm',
    Matroska: 'mkv',
    MP3: 'mp3',
    WAVE: 'wav',
    Ogg: 'ogg',
    FLAC: 'flac',
  };
  const ext = byName[formatName];
  if (!ext) return null;
  // Keep .m4a / .m4v names for MP4-family files.
  const own = fileName.toLowerCase().match(/\.(m4a|m4v)$/)?.[1];
  return ext === 'mp4' && own ? own : ext;
}

export const outName = (fileName: string, ext: string, suffix = '') =>
  `${fileName.replace(/\.[^.]+$/, '') || 'media'}${suffix}.${ext}`;

export const MIME: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  flac: 'audio/flac',
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  mkv: 'video/x-matroska',
};

// ---------- browser-only part ----------

export interface ProbeResult {
  duration: number;
  hasVideo: boolean;
  hasAudio: boolean;
  formatName: string;
  width?: number;
  height?: number;
}

const friendly = (err: unknown): Error => {
  const msg = (err as Error)?.message || String(err);
  if (/unsupported|unrecognized|format/i.test(msg) && !/codec/i.test(msg))
    return new Error('This file type isn’t supported. Try an MP4, MOV, WebM, MKV, MP3, WAV, M4A, OGG or FLAC file.');
  return err instanceof Error ? err : new Error(msg);
};

export async function probe(file: File): Promise<ProbeResult> {
  const { Input, BlobSource, ALL_FORMATS } = await import('mediabunny');
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const format = await input.getFormat();
    const video = await input.getPrimaryVideoTrack();
    const audio = await input.getPrimaryAudioTrack();
    if (!video && !audio) throw new Error('No audio or video found in this file.');
    const duration = await input.computeDuration();
    return {
      duration,
      hasVideo: !!video,
      hasAudio: !!audio,
      formatName: format.name,
      width: video ? await video.getDisplayWidth() : undefined,
      height: video ? await video.getDisplayHeight() : undefined,
    };
  } catch (err) {
    throw friendly(err);
  } finally {
    input.dispose();
  }
}

export interface ConvertOptions {
  /** Output format. "same" keeps the input's container (for trimming). */
  to: MediaTarget;
  start?: number;
  end?: number;
  /** Re-encode so the cut lands on the exact frame (slower). Otherwise cuts snap to the nearest key frame. */
  exact?: boolean;
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
}

export interface ConvertResult {
  blob: Blob;
  ext: string;
  /** Tracks that couldn't be kept, in plain words. */
  dropped: string[];
}

export async function convertMedia(file: File, opts: ConvertOptions): Promise<ConvertResult> {
  const mb = await import('mediabunny');
  const input = new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
  try {
    let ext: string;
    if (opts.to === 'same') {
      const format = await input.getFormat().catch((e) => {
        throw friendly(e);
      });
      const e = sameFormatExt(format.name, file.name);
      if (!e) throw new Error('This file type can’t be trimmed here. Convert it to MP4 first.');
      ext = e;
    } else {
      ext = TARGETS[opts.to].ext;
    }

    const audioOnly = ['mp3', 'wav', 'm4a', 'ogg', 'flac'].includes(ext);
    if (audioOnly && !(await input.getPrimaryAudioTrack())) throw new Error('This video has no sound to extract.');

    let format: InstanceType<typeof mb.OutputFormat>;
    switch (ext) {
      case 'mp3':
        format = new mb.Mp3OutputFormat();
        if (!(await mb.canEncodeAudio('mp3'))) {
          const { registerMp3Encoder } = await import('@mediabunny/mp3-encoder');
          registerMp3Encoder();
        }
        break;
      case 'wav':
        format = new mb.WavOutputFormat();
        break;
      case 'ogg':
        format = new mb.OggOutputFormat();
        break;
      case 'flac':
        format = new mb.FlacOutputFormat();
        break;
      case 'webm':
        format = new mb.WebMOutputFormat();
        break;
      case 'mkv':
        format = new mb.MkvOutputFormat();
        break;
      case 'mov':
        format = new mb.MovOutputFormat({ fastStart: 'in-memory' });
        break;
      default: // mp4, m4a, m4v
        format = new mb.Mp4OutputFormat({ fastStart: 'in-memory' });
    }

    const target = new mb.BufferTarget();
    const output = new mb.Output({ format, target });
    const trimming = opts.start !== undefined || opts.end !== undefined;

    // Mediabunny copies the original streams when they already fit the container, and otherwise
    // picks a codec the browser can encode. For MP4/MOV we steer away from VP9/Opus-in-MP4, which
    // older devices can't play: keep H.264/HEVC and AAC/MP3 as they are, re-encode anything else to H.264/AAC.
    const appleish = (ext === 'mp4' || ext === 'mov') && opts.to !== 'same';
    const canAvc = appleish && (await mb.canEncodeVideo('avc'));
    const canAac = (appleish || ext === 'm4a') && (await mb.canEncodeAudio('aac'));
    // Note: passing any quality forces a re-encode, so only set it where we re-encode anyway.
    // Mediabunny's own default when it must re-encode is "high".
    const mp3Rate = new mb.Quality({ bitrate: 192_000 });

    const conversion = await mb.Conversion.init({
      input,
      output,
      tracks: 'primary',
      video: async (track) => {
        if (audioOnly) return { discard: true };
        const c = await track.getCodec();
        return { codec: canAvc && c !== 'avc' && c !== 'hevc' ? 'avc' : undefined };
      },
      audio: async (track) => {
        const c = await track.getCodec();
        if (ext === 'mp3') return c === 'mp3' ? {} : { quality: mp3Rate };
        if (ext === 'm4a') return c === 'aac' ? {} : { codec: 'aac', quality: mp3Rate };
        return { codec: canAac && c !== 'aac' && c !== 'mp3' ? 'aac' : undefined };
      },
      trim: trimming ? { start: opts.start, end: opts.end } : undefined,
      // A small timeline shift lets streams with encoder delay (e.g. AAC priming) be copied instead of
      // re-encoded; audio and video stay in sync either way.
      copy: opts.exact ? false : { shiftTolerance: 0.5 },
      showWarnings: false,
    });

    if (!conversion.isValid) {
      const why = conversion.discardedTracks.map((d) => d.reason).join(', ');
      throw new Error(
        why.includes('no_encodable')
          ? `Your browser can’t create ${ext.toUpperCase()} files. Try ${ext === 'm4a' ? 'MP3' : 'MP4 or MP3'}, or use Chrome, Edge or Safari 26+.`
          : 'Your browser can’t read the audio or video in this file. Try the latest Chrome, Edge or Safari (26+).',
      );
    }
    const dropped = conversion.discardedTracks
      .filter((d) => d.reason !== 'discarded_by_user')
      .map((d) => `${d.track.type} track (${d.reason.replace(/_/g, ' ')})`);

    if (opts.onProgress) conversion.onProgress = (p) => opts.onProgress!(Math.min(1, p));
    const abort = () => void conversion.cancel();
    opts.signal?.addEventListener('abort', abort, { once: true });
    try {
      await conversion.execute();
    } finally {
      opts.signal?.removeEventListener('abort', abort);
    }
    const buffer = target.buffer;
    if (!buffer) throw new Error('Conversion produced no data.');
    return { blob: new Blob([buffer], { type: MIME[ext] || 'application/octet-stream' }), ext, dropped };
  } catch (err) {
    if (err instanceof mb.ConversionCanceledError) throw new Error('Canceled.');
    throw friendly(err);
  } finally {
    input.dispose();
  }
}
