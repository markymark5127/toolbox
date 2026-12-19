import { describe, expect, it } from 'vitest';
import { checkRange, formatTime, outName, parseTime, sameFormatExt } from '../src/lib/media';

describe('media time helpers', () => {
  it('parses seconds, m:ss and h:mm:ss', () => {
    expect(parseTime('95')).toBe(95);
    expect(parseTime('1:35')).toBe(95);
    expect(parseTime('1:35.5')).toBe(95.5);
    expect(parseTime('1:02:03')).toBe(3723);
    expect(parseTime(' 0:07 ')).toBe(7);
  });
  it('rejects bad times', () => {
    expect(parseTime('')).toBeNull();
    expect(parseTime('1:75')).toBeNull();
    expect(parseTime('abc')).toBeNull();
    expect(parseTime('-5')).toBeNull();
    expect(parseTime('1:2:3:4')).toBeNull();
  });
  it('formats times', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(83.25)).toBe('1:23.3');
    expect(formatTime(3725)).toBe('1:02:05');
    expect(formatTime(59.96)).toBe('1:00');
    expect(parseTime(formatTime(754.4))).toBe(754.4);
  });
  it('checks ranges against the duration', () => {
    expect(checkRange('0:10', '0:40', 120)).toEqual({ ok: true, start: 10, end: 40 });
    expect(checkRange('', '', 120)).toEqual({ ok: true, start: 0, end: 120 });
    expect(checkRange('1:00', '5:00', 120)).toEqual({ ok: true, start: 60, end: 120 });
    expect(checkRange('0:40', '0:10', 120).ok).toBe(false);
    expect(checkRange('2:00', '', 120).ok).toBe(false);
    expect(checkRange('x', '', 120).ok).toBe(false);
  });
  it('names output files', () => {
    expect(outName('My Video.MOV', 'mp3')).toBe('My Video.mp3');
    expect(outName('clip.final.mp4', 'mp4', '-clip')).toBe('clip.final-clip.mp4');
    expect(sameFormatExt('QuickTime File Format', 'IMG_1234.MOV')).toBe('mov');
    expect(sameFormatExt('MP4', 'song.m4a')).toBe('m4a');
    expect(sameFormatExt('MP4', 'video.mp4')).toBe('mp4');
    expect(sameFormatExt('MPEG Transport Stream', 'a.ts')).toBeNull();
  });
});
