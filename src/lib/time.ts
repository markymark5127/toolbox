// Pure helpers for the Unix timestamp converter (no DOM) — unit tested.

export type TsUnit = 'seconds' | 'milliseconds' | 'microseconds' | 'nanoseconds';

/** JavaScript dates run from -8.64e15 to 8.64e15 ms (about ±273,000 years). */
const MAX_MS = 8.64e15;

/**
 * Guesses the unit from the size of the number, the same way most converters do:
 * up to 11 digits is seconds (good until the year 5138), then ms, µs, ns.
 */
export function detectUnit(n: number): TsUnit {
  const a = Math.abs(n);
  if (a < 1e11) return 'seconds';
  if (a < 1e14) return 'milliseconds';
  if (a < 1e17) return 'microseconds';
  return 'nanoseconds';
}

const PER_MS: Record<TsUnit, number> = { seconds: 1e-3, milliseconds: 1, microseconds: 1e3, nanoseconds: 1e6 };

export interface ParsedTs {
  /** Milliseconds since 1970-01-01T00:00:00Z. */
  ms: number;
  unit: TsUnit;
}

/** Parses a timestamp typed or pasted by a person. `unit: 'auto'` guesses from the size. */
export function parseTimestamp(input: string, unit: TsUnit | 'auto' = 'auto'): ParsedTs {
  const s = input.trim().replace(/[\s,_]/g, '');
  if (!s) throw new Error('Enter a timestamp first.');
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) throw new Error('A Unix timestamp is a number, like 1700000000.');
  const n = Number(s);
  const u = unit === 'auto' ? detectUnit(n) : unit;
  const ms = n / PER_MS[u];
  if (!Number.isFinite(ms) || Math.abs(ms) > MAX_MS) throw new Error('That timestamp is outside the range a calendar date can show.');
  return { ms, unit: u };
}

/** Human "3 days ago" / "in 2 hours" between two instants (ms). */
export function relativeTime(ms: number, nowMs: number): string {
  const diff = (ms - nowMs) / 1000;
  const a = Math.abs(diff);
  if (a < 1) return 'now';
  const steps: [number, string][] = [
    [31557600, 'year'],
    [2629800, 'month'],
    [86400, 'day'],
    [3600, 'hour'],
    [60, 'minute'],
    [1, 'second'],
  ];
  const [size, name] = steps.find(([s]) => a >= s)!;
  const v = Math.floor(a / size);
  const text = `${v} ${name}${v === 1 ? '' : 's'}`;
  return diff > 0 ? `in ${text}` : `${text} ago`;
}

/**
 * Turns a date and time (as an <input type="datetime-local"> gives it, "YYYY-MM-DDTHH:mm[:ss]")
 * into milliseconds since the epoch, read either as UTC or as the device's local time.
 */
export function dateTimeToMs(value: string, zone: 'utc' | 'local'): number {
  const m = value.trim().match(/^(\d{4,6})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/);
  if (!m) throw new Error('Pick a date and time first.');
  const [y, mo, d, h = 0, mi = 0, sec = 0] = m.slice(1, 7).map((x) => (x === undefined ? 0 : Number(x)));
  const msPart = m[7] ? Number(m[7].padEnd(3, '0')) : 0;
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || sec > 59) throw new Error('That date or time doesn’t exist.');
  // setFullYear (not the Date constructor) so years 0–99 aren't read as 1900–1999.
  const date = new Date(0);
  if (zone === 'utc') {
    date.setUTCFullYear(y, mo - 1, d);
    date.setUTCHours(h, mi, sec, msPart);
  } else {
    date.setFullYear(y, mo - 1, d);
    date.setHours(h, mi, sec, msPart);
  }
  // Dates quietly roll Feb 30 over to Mar 2; refuse instead of giving a wrong answer.
  const back = zone === 'utc' ? [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()] : [date.getFullYear(), date.getMonth() + 1, date.getDate()];
  if (back[0] !== y || back[1] !== mo || back[2] !== d) throw new Error('That date doesn’t exist.');
  return date.getTime();
}
