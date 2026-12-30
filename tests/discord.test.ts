import { describe, expect, it } from 'vitest';
import { DISCORD_STYLES, discordTag, parseDiscordTag, previewStyle, zonedInputValue, zonedToMs } from '../src/lib/discord';

// 1,700,000,000 s = 2023-11-14 22:13:20 UTC (hand-checked in time.test.ts).
const T = 1_700_000_000_000;
const iso = (value: string, zone: string) => new Date(zonedToMs(value, zone).ms).toISOString();
// Newer ICU versions put a narrow no-break space before AM/PM.
const show = (code: string, locale = 'en-US') => previewStyle(T, code, T, locale, 'UTC').replace(/\s/g, ' ');

describe('discord timestamps', () => {
  it('writes tags in whole seconds', () => {
    expect(discordTag(T, 'R')).toBe('<t:1700000000:R>');
    expect(discordTag(T + 999, 'f')).toBe('<t:1700000000:f>');
    expect(DISCORD_STYLES.map((s) => s.code).sort()).toEqual(['D', 'F', 'R', 'S', 'T', 'd', 'f', 's', 't']);
  });

  it('previews every style', () => {
    expect(show('t')).toBe('10:13 PM');
    expect(show('T')).toBe('10:13:20 PM');
    expect(show('d')).toBe('11/14/2023');
    expect(show('D')).toBe('November 14, 2023');
    expect(show('f')).toBe('November 14, 2023 at 10:13 PM');
    expect(show('F')).toBe('Tuesday, November 14, 2023 at 10:13 PM');
    expect(show('s')).toBe('11/14/2023, 10:13 PM');
    expect(show('S')).toBe('11/14/2023, 10:13:20 PM');
    expect(show('d', 'en-GB')).toBe('14/11/2023');
    expect(previewStyle(T, 'R', T - 2 * 3_600_000)).toBe('in 2 hours');
    expect(previewStyle(T, 'R', T + 3 * 86_400_000)).toBe('3 days ago');
  });

  it('converts a clock time in any time zone', () => {
    expect(zonedToMs('2023-11-14T22:13:20', 'UTC')).toEqual({ ms: T, repeated: false });
    expect(zonedToMs('2023-11-14T17:13:20', 'America/New_York').ms).toBe(T); // UTC−5
    expect(zonedToMs('2023-11-15T07:13:20', 'Asia/Tokyo').ms).toBe(T); // UTC+9, next day
    expect(zonedToMs('2023-11-15T03:43:20', 'Asia/Kolkata').ms).toBe(T); // UTC+5:30
    expect(iso('2026-07-04T20:00', 'America/New_York')).toBe('2026-07-05T00:00:00.000Z'); // summer: UTC−4
    expect(zonedInputValue(T, 'Asia/Tokyo')).toBe('2023-11-15T07:13:20');
  });

  it('handles clock changes', () => {
    // US clocks jump 2:00 → 3:00 on 8 March 2026, and repeat 1:00–2:00 on 1 November 2026.
    expect(() => zonedToMs('2026-03-08T02:30', 'America/New_York')).toThrow(/skip/);
    expect(iso('2026-03-08T01:59', 'America/New_York')).toBe('2026-03-08T06:59:00.000Z');
    expect(iso('2026-03-08T03:00', 'America/New_York')).toBe('2026-03-08T07:00:00.000Z');
    expect(zonedToMs('2026-11-01T01:30', 'America/New_York')).toEqual({ ms: Date.UTC(2026, 10, 1, 5, 30), repeated: true });
    expect(zonedToMs('2026-11-01T02:00', 'America/New_York')).toEqual({ ms: Date.UTC(2026, 10, 1, 7), repeated: false });
  });

  it('reads tags and explains bad ones', () => {
    expect(parseDiscordTag(' <t:1700000000:R> ')).toEqual({ ms: T, code: 'R' });
    expect(parseDiscordTag('<t:1700000000>')).toEqual({ ms: T, code: 'f' });
    expect(() => parseDiscordTag('1700000000')).toThrow(/looks like/);
    expect(() => parseDiscordTag('<t:1700000000:x>')).toThrow(/isn’t a Discord style/);
    expect(() => parseDiscordTag('<t:9999999999999>')).toThrow(/seconds/);
    expect(() => zonedToMs('', 'UTC')).toThrow(/Pick a date/);
    expect(() => zonedToMs('1969-12-31T00:00', 'UTC')).toThrow(/1970/);
  });
});
