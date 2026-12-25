import { isoWeek, kstMidnight } from './week';

describe('isoWeek (KST)', () => {
  it('2026-12-28 is week 53 of 2026', () => expect(isoWeek(kstMidnight('2026-12-28'))).toEqual({ year: 2026, week: 53 }));
  it('2027-01-04 is week 1 of 2027', () => expect(isoWeek(kstMidnight('2027-01-04'))).toEqual({ year: 2027, week: 1 }));
  it('uses Korean time, not UTC', () =>
    // 월요일 0시 KST = 일요일 15시 UTC
    expect(isoWeek(new Date('2027-01-03T15:00:00Z'))).toEqual({ year: 2027, week: 1 }));
});
