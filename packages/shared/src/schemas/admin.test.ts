import { describe, expect, it } from 'vitest';
import { AdminUsersQuery } from './admin.js';

describe('AdminUsersQuery', () => {
  it('defaults to newest members first', () => {
    expect(AdminUsersQuery.parse({})).toEqual({ sort: 'recent' });
  });

  it('accepts a search word and a page cursor, trimming the word', () => {
    expect(AdminUsersQuery.parse({ sort: 'posts', q: '  mango ', cursor: '30' })).toEqual({
      sort: 'posts',
      q: 'mango',
      cursor: '30',
    });
  });

  it('drops an empty search and rejects unknown sorts or long searches', () => {
    expect(AdminUsersQuery.parse({ q: '   ' })).toEqual({ sort: 'recent' });
    expect(AdminUsersQuery.safeParse({ sort: 'likes' }).success).toBe(false);
    expect(AdminUsersQuery.safeParse({ q: 'a'.repeat(31) }).success).toBe(false);
  });
});
