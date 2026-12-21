import { describe, expect, it } from 'vitest';
import { TrendingVideosQuery } from './trending.js';

describe('TrendingVideosQuery', () => {
  it('defaults to the MEME source', () => {
    expect(TrendingVideosQuery.parse({})).toEqual({ source: 'MEME' });
  });

  it('accepts POPULAR and rejects unknown sources', () => {
    expect(TrendingVideosQuery.parse({ source: 'POPULAR' }).source).toBe('POPULAR');
    expect(TrendingVideosQuery.safeParse({ source: 'TIKTOK' }).success).toBe(false);
  });
});
