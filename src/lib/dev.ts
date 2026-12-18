// Pure helpers for developer tools (no DOM) — unit tested.

export type JsonResult = { ok: true; text: string } | { ok: false; error: string; line?: number; col?: number };

const position = (src: string, msg: string): { line?: number; col?: number } => {
  const m = msg.match(/position (\d+)/i);
  const lc = msg.match(/line (\d+) column (\d+)/i);
  if (lc) return { line: +lc[1], col: +lc[2] };
  if (!m) return {};
  const pos = +m[1];
  const before = src.slice(0, pos).split('\n');
  return { line: before.length, col: before[before.length - 1].length + 1 };
};

export function formatJson(src: string, indent: number | 'min' = 2): JsonResult {
  if (!src.trim()) return { ok: false, error: 'Paste some JSON first.' };
  try {
    const val = JSON.parse(src);
    const text = indent === 'min' ? JSON.stringify(val) : JSON.stringify(val, null, indent);
    return { ok: true, text };
  } catch (e) {
    const msg = (e as Error).message;
    return { ok: false, error: msg, ...position(src, msg) };
  }
}

export function b64encode(text: string, urlSafe = false): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const b64 = btoa(bin);
  return urlSafe ? b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : b64;
}

export function b64decode(input: string): string {
  let s = input.trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) throw new Error('That isn’t valid Base64.');
  s += '='.repeat((4 - (s.length % 4)) % 4);
  const bin = atob(s);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
  dates: { claim: string; iso: string; relative: string }[];
  expired: boolean | null;
}

const rel = (secs: number, now: number): string => {
  const d = secs - now;
  const abs = Math.abs(d);
  const unit =
    abs < 60 ? `${Math.round(abs)} seconds` : abs < 3600 ? `${Math.round(abs / 60)} minutes` : abs < 86400 ? `${Math.round(abs / 3600)} hours` : `${Math.round(abs / 86400)} days`;
  return d >= 0 ? `in ${unit}` : `${unit} ago`;
};

export function decodeJwt(token: string, nowSecs = Date.now() / 1000): DecodedJwt {
  const parts = token.trim().replace(/^Bearer\s+/i, '').split('.');
  if (parts.length < 2) throw new Error('A JWT has three parts separated by dots.');
  const parse = (p: string, what: string) => {
    try {
      return JSON.parse(b64decode(p));
    } catch {
      throw new Error(`The ${what} isn’t valid Base64URL JSON.`);
    }
  };
  const header = parse(parts[0], 'header');
  const payload = parse(parts[1], 'payload');
  const dates = (['iat', 'nbf', 'exp'] as const)
    .filter((c) => typeof payload[c] === 'number')
    .map((c) => ({ claim: c, iso: new Date(payload[c] * 1000).toISOString(), relative: rel(payload[c], nowSecs) }));
  return {
    header,
    payload,
    signature: parts[2] ?? '',
    dates,
    expired: typeof payload.exp === 'number' ? payload.exp < nowSecs : null,
  };
}
