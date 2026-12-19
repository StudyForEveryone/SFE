import { describe, expect, it } from 'vitest';
import { HandleSchema } from './user.js';

describe('HandleSchema', () => {
  it.each(['ab', 'a-b', 'a'.repeat(21), '한글이름'])('rejects %s', (h) => {
    expect(HandleSchema.safeParse(h).success).toBe(false);
  });
  it.each(['sfe_official', 'abc', 'A1_b2'])('accepts %s', (h) => {
    expect(HandleSchema.safeParse(h).success).toBe(true);
  });
});
