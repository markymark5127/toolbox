// Pure helpers for the Discord timestamp generator (no DOM) — unit tested.
import { dateTimeToMs, relativeTime } from './time';

export interface DiscordStyle {
  /** The letter after the second colon in <t:SECONDS:STYLE>. */
  code: string;
  label: string;
  format?: Intl.DateTimeFormatOptions;
}

const SHORT_DATE: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit' };
const SHORT_TIME: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };
const LONG_TIME: Intl.DateTimeFormatOptions = { ...SHORT_TIME, second: '2-digit' };

/** Same letters as TimestampStyles in @discordjs/formatters 0.6.2. */
export const DISCORD_STYLES: DiscordStyle[] = [
  { code: 'R', label: 'Relative (countdown)' },
  { code: 'F', label: 'Weekday, date and time', format: { dateStyle: 'full', timeStyle: 'short' } },
  { code: 'f', label: 'Date and time', format: { dateStyle: 'long', timeStyle: 'short' } },
  { code: 'D', label: 'Long date', format: { dateStyle: 'long' } },
  { code: 'd', label: 'Short date', format: SHORT_DATE },
  { code: 't', label: 'Time', format: SHORT_TIME },
  { code: 'T', label: 'Time with seconds', format: LONG_TIME },
  { code: 's', label: 'Short date and time', format: { ...SHORT_DATE, ...SHORT_TIME } },
  { code: 'S', label: 'Short date, time with seconds', format: { ...SHORT_DATE, ...LONG_TIME } },
];

/** Discord counts whole seconds, not milliseconds. */
export const discordTag = (ms: number, code: string): string => `<t:${Math.floor(ms / 1000)}:${code}>`;

/** Roughly what a reader sees. Discord uses the reader's own language and time zone. */
export function previewStyle(ms: number, code: string, nowMs: number, locale?: string, timeZone?: string): string {
  const style = DISCORD_STYLES.find((s) => s.code === code);
  if (!style) throw new Error(`Unknown style ${code}`);
  if (!style.format) return relativeTime(ms, nowMs);
  return new Intl.DateTimeFormat(locale, { ...style.format, timeZone }).format(ms);
}

/** Reads a tag like <t:1700000000:R>. With no letter, Discord shows it as style f. */
export function parseDiscordTag(input: string): { ms: number; code: string } {
  const m = input.trim().match(/^<t:(-?\d{1,13})(?::([a-z]))?>$/i);
  if (!m) throw new Error('A Discord timestamp looks like <t:1700000000:R>.');
  const code = m[2] ?? 'f';
  if (!DISCORD_STYLES.some((s) => s.code === code)) throw new Error(`“${code}” isn’t a Discord style. Use one of ${DISCORD_STYLES.map((s) => s.code).join(', ')}.`);
  const ms = Number(m[1]) * 1000;
  if (Math.abs(ms) > 8.64e15) throw new Error('That number is too big to be a date. Discord uses seconds, not milliseconds.');
  return { ms, code };
}

/** The clock reading in a time zone, written as if it were UTC milliseconds. */
function wallClock(ms: number, timeZone: string): number {
  const p: Record<string, number> = {};
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  });
  for (const { type, value } of fmt.formatToParts(ms)) p[type] = Number(value);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

/** Formats an instant for <input type="datetime-local"> as read on a clock in `timeZone`. */
export const zonedInputValue = (ms: number, timeZone: string): string => new Date(wallClock(ms, timeZone)).toISOString().slice(0, 19);

/**
 * Turns "YYYY-MM-DDTHH:mm[:ss]" on a clock in `timeZone` into epoch milliseconds.
 * Refuses times skipped when clocks go forward. When clocks go back and a time
 * happens twice, returns the first one and sets `repeated`.
 */
export function zonedToMs(value: string, timeZone: string): { ms: number; repeated: boolean } {
  const wall = dateTimeToMs(value, 'utc');
  const year = new Date(wall).getUTCFullYear();
  if (year < 1970 || year > 9999) throw new Error('Pick a year from 1970 to 9999.');
  const DAY = 86_400_000;
  // The offsets a day either side cover both sides of any clock change.
  const offsets = [wall - DAY, wall + DAY].map((t) => wallClock(t, timeZone) - t);
  const hits = [...new Set(offsets.map((o) => wall - o))].filter((t) => wallClock(t, timeZone) === wall);
  if (!hits.length) throw new Error('Clocks in that time zone skip this time when they go forward. Pick a time an hour later.');
  return { ms: Math.min(...hits), repeated: hits.length > 1 };
}
