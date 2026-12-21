import { describe, expect, it } from 'vitest';
import { formatCount, formatRelative, youtubeId } from './format';

describe('formatRelative', () => {
  const now = new Date('2026-12-19T12:00:00+09:00').getTime();
  const ago = (ms: number) => new Date(now - ms).toISOString();
  it.each([
    [10 * 1000, '방금'],
    [5 * 60 * 1000, '5분'],
    [2 * 60 * 60 * 1000, '2시간'],
    [3 * 24 * 60 * 60 * 1000, '3일'],
  ])('%i ms ago → %s', (ms, expected) => {
    expect(formatRelative(ago(ms), now)).toBe(expected);
  });
  it('falls back to M월 D일 after 7 days', () => {
    expect(formatRelative('2026-11-02T09:00:00+09:00', now)).toBe('11월 2일');
  });
});

describe('youtubeId', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ?t=10', 'dQw4w9WgXcQ'],
    ['https://m.youtube.com/shorts/abcDEF12345', 'abcDEF12345'],
    ['https://www.youtube.com/embed/abcDEF12345', 'abcDEF12345'],
  ])('%s → %s', (url, id) => {
    expect(youtubeId(url)).toBe(id);
  });
  it('returns null for non-youtube or malformed urls', () => {
    expect(youtubeId('https://evil.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(youtubeId('not a url')).toBeNull();
    expect(youtubeId('https://www.youtube.com/watch')).toBeNull();
  });
});

describe('formatCount', () => {
  it.each([
    [999, '999'],
    [1234, '1,234'],
    [12_000, '1.2만'],
    [120_000, '12만'],
    [1_500_000, '150만'],
    [230_000_000, '2.3억'],
  ])('%i → %s', (n, expected) => {
    expect(formatCount(n)).toBe(expected);
  });
});
