import { describe, expect, it } from 'vitest';
import { deadlineLabel, formatCountdown } from './battle';

const S = 1000, M = 60 * S, H = 60 * M, D = 24 * H;

describe('formatCountdown', () => {
  it('shows days and a clock', () => expect(formatCountdown(3 * D + 14 * H + 22 * M + 5 * S)).toBe('D-3 · 14:22:05'));
  it('drops days on the last day', () => expect(formatCountdown(5 * H + 3 * M + 9 * S)).toBe('05:03:09'));
  it('says closed at zero', () => expect(formatCountdown(0)).toBe('마감'));
});

describe('deadlineLabel', () => {
  it('counts whole days left', () => expect(deadlineLabel(3 * D + 2 * H)).toBe('마감까지 3일'));
  it('says today on the last day', () => expect(deadlineLabel(5 * H)).toBe('오늘 마감'));
  it('says closed after the end', () => expect(deadlineLabel(-1)).toBe('마감'));
});
