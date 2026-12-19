import { describe, expect, it } from 'vitest';
import { CreatePostInput } from './post.js';

describe('CreatePostInput', () => {
  const base = { category: 'STUDY' as const };

  it('accepts a 500-char body', () => {
    expect(CreatePostInput.safeParse({ ...base, body: 'a'.repeat(500) }).success).toBe(true);
  });

  it('rejects a 501-char body', () => {
    expect(CreatePostInput.safeParse({ ...base, body: 'a'.repeat(501) }).success).toBe(false);
  });

  it('rejects whitespace-only body', () => {
    expect(CreatePostInput.safeParse({ ...base, body: '   ' }).success).toBe(false);
  });

  it('rejects unknown category', () => {
    expect(CreatePostInput.safeParse({ category: 'MUSIC', body: 'hi' }).success).toBe(false);
  });

  it('accepts youtube.com and youtu.be urls', () => {
    for (const youtubeUrl of ['https://www.youtube.com/watch?v=abc123', 'https://youtu.be/abc123']) {
      expect(CreatePostInput.safeParse({ ...base, body: 'hi', youtubeUrl }).success).toBe(true);
    }
  });

  it('rejects non-youtube urls', () => {
    const r = CreatePostInput.safeParse({ ...base, body: 'hi', youtubeUrl: 'https://evil.com/watch?v=1' });
    expect(r.success).toBe(false);
  });
});
