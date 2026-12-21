import { LEGACY_SEED_HANDLES, SEED_POSTS, SEED_USERS } from './seed-data';

const handles = new Set(SEED_USERS.map((u) => u.handle));

describe('seed data', () => {
  it('only references seed users as authors, likers and commenters', () => {
    for (const p of SEED_POSTS) {
      expect(handles).toContain(p.author);
      for (const h of p.likedBy ?? []) expect(handles).toContain(h);
      for (const c of p.comments ?? []) expect(handles).toContain(c.author);
    }
  });

  it('follows the app rules (handle format, 1-500 char posts)', () => {
    for (const u of SEED_USERS) expect(u.handle).toMatch(/^[a-zA-Z0-9_]{3,20}$/);
    for (const p of SEED_POSTS) {
      expect(p.body.trim().length).toBeGreaterThan(0);
      expect(p.body.length).toBeLessThanOrEqual(500);
    }
  });

  it('reads like a general SNS, not an exam/admissions board', () => {
    const exam = /입시|수능|수시|정시|내신|모평|학평|학생부|재수|오답/;
    for (const u of SEED_USERS) expect(u.bio).not.toMatch(exam);
    for (const p of SEED_POSTS) {
      expect(p.body).not.toMatch(exam);
      for (const c of p.comments ?? []) expect(c.body).not.toMatch(exam);
    }
  });

  it('cleans up accounts from the old education-themed seed on re-run', () => {
    expect(LEGACY_SEED_HANDLES).toEqual(expect.arrayContaining(['snu_senior', 'jungsi_win', 'career_note']));
    for (const h of LEGACY_SEED_HANDLES) expect(handles).not.toContain(h);
  });
});
