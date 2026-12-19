import { describe, expect, it } from 'vitest';
import { dateTimeToMs, detectUnit, parseTimestamp, relativeTime } from '../src/lib/time';

const iso = (ms: number) => new Date(ms).toISOString();

describe('unix timestamps', () => {
  it('converts seconds to dates (hand-checked)', () => {
    // 1,700,000,000 s = 19,675 days + 80,000 s → day 318 of 2023 (14 Nov) at 22:13:20 UTC.
    expect(iso(parseTimestamp('1700000000').ms)).toBe('2023-11-14T22:13:20.000Z');
    expect(iso(parseTimestamp('0').ms)).toBe('1970-01-01T00:00:00.000Z');
    // Largest signed 32-bit value: the "Year 2038" moment.
    expect(iso(parseTimestamp('2147483647').ms)).toBe('2038-01-19T03:14:07.000Z');
    // Negative = before 1970: one day earlier.
    expect(iso(parseTimestamp('-86400').ms)).toBe('1969-12-31T00:00:00.000Z');
    expect(iso(parseTimestamp(' 1,700,000,000 ').ms)).toBe('2023-11-14T22:13:20.000Z');
    expect(parseTimestamp('1700000000.5').ms).toBe(1700000000500);
  });

  it('detects milliseconds, microseconds and nanoseconds by size', () => {
    expect(parseTimestamp('1000000000000')).toEqual({ ms: 1e12, unit: 'milliseconds' });
    expect(iso(1e12)).toBe('2001-09-09T01:46:40.000Z');
    expect(parseTimestamp('1700000000123456')).toEqual({ ms: 1700000000123.456, unit: 'microseconds' });
    const ns = parseTimestamp('1700000000123456789');
    expect(ns.unit).toBe('nanoseconds');
    expect(Math.round(ns.ms)).toBe(1700000000123);
    expect(detectUnit(99_999_999_999)).toBe('seconds');
    expect(detectUnit(100_000_000_000)).toBe('milliseconds');
    expect(detectUnit(-1e12)).toBe('milliseconds');
  });

  it('honours a chosen unit', () => {
    expect(parseTimestamp('1700000000', 'milliseconds').ms).toBe(1700000000);
    expect(iso(parseTimestamp('1700000000', 'milliseconds').ms)).toBe('1970-01-20T16:13:20.000Z');
  });

  it('rejects things that are not timestamps', () => {
    expect(() => parseTimestamp('')).toThrow(/Enter/);
    expect(() => parseTimestamp('abc')).toThrow(/number/);
    expect(() => parseTimestamp('2023-11-14')).toThrow(/number/);
    expect(() => parseTimestamp('1e30', 'seconds')).toThrow(/range/);
  });

  it('turns a UTC date and time into a timestamp', () => {
    expect(dateTimeToMs('2023-11-14T22:13:20', 'utc')).toBe(1700000000000);
    expect(dateTimeToMs('2023-11-14T22:13', 'utc')).toBe(1699999980000);
    expect(dateTimeToMs('1970-01-01T00:00', 'utc')).toBe(0);
    expect(dateTimeToMs('2024-02-29T12:00', 'utc')).toBe(Date.UTC(2024, 1, 29, 12));
    expect(new Date(dateTimeToMs('0050-06-01T00:00', 'utc')).getUTCFullYear()).toBe(50);
    expect(() => dateTimeToMs('2023-02-29T00:00', 'utc')).toThrow(/exist/);
    expect(() => dateTimeToMs('', 'utc')).toThrow();
  });

  it('reads local time in the device time zone', () => {
    const ms = dateTimeToMs('2023-11-14T22:13:20', 'local');
    expect(ms).toBe(new Date(2023, 10, 14, 22, 13, 20).getTime());
  });

  it('describes relative time', () => {
    const day = 86400000;
    expect(relativeTime(0, 3 * day)).toBe('3 days ago');
    expect(relativeTime(90 * 60000, 0)).toBe('in 1 hour');
    expect(relativeTime(1000, 0)).toBe('in 1 second');
    expect(relativeTime(0, 0)).toBe('now');
    expect(relativeTime(0, 400 * day)).toBe('1 year ago');
  });
});
