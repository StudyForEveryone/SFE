import { describe, expect, it } from 'vitest';
import { CreateBattleEntryInput, CreateBattleTopicInput } from './battle.js';

describe('CreateBattleTopicInput', () => {
  it('accepts a Monday', () => {
    expect(CreateBattleTopicInput.safeParse({ startsOn: '2026-12-28', title: '월요일 아침 9시의 나' }).success).toBe(true);
  });
  it('rejects a day that is not Monday', () => {
    expect(CreateBattleTopicInput.safeParse({ startsOn: '2026-12-27', title: '일요일' }).success).toBe(false);
  });
  it('limits the title to 40 characters', () => {
    expect(CreateBattleTopicInput.safeParse({ startsOn: '2026-12-28', title: '가'.repeat(41) }).success).toBe(false);
  });
});

describe('CreateBattleEntryInput', () => {
  it('trims and allows up to 100 characters', () => {
    expect(CreateBattleEntryInput.parse({ body: '  드립  ' }).body).toBe('드립');
    expect(CreateBattleEntryInput.safeParse({ body: '가'.repeat(101) }).success).toBe(false);
  });
});
