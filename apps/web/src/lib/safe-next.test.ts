import { describe, expect, it } from 'vitest';
import { safeNext } from './safe-next';

describe('safeNext', () => {
  it('keeps internal paths', () => {
    expect(safeNext('/posts/abc?x=1')).toBe('/posts/abc?x=1');
  });
  it.each([null, undefined, '', 'https://evil.com', '//evil.com', '/\\evil.com', 'javascript:alert(1)', '/\t/evil.com', '/\n/evil.com', '/\r\n/evil.com'])(
    'falls back to / for %s',
    (v) => {
      expect(safeNext(v)).toBe('/');
    },
  );
});
