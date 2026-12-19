import { describe, expect, it } from 'vitest';
import { CreateCommentInput } from './comment.js';

describe('CreateCommentInput', () => {
  it('accepts 300 chars and rejects 301', () => {
    expect(CreateCommentInput.safeParse({ body: 'a'.repeat(300) }).success).toBe(true);
    expect(CreateCommentInput.safeParse({ body: 'a'.repeat(301) }).success).toBe(false);
  });
  it('rejects whitespace-only', () => {
    expect(CreateCommentInput.safeParse({ body: ' \n ' }).success).toBe(false);
  });
});
