import { describe, expect, it } from 'vitest';
import { IDLE_AFTER_MS, POLL_MS, pollInterval } from './poll';

describe('pollInterval', () => {
  const now = 1_000_000_000;
  it('polls while the person is active', () => expect(pollInterval(now - 60_000, now)).toBe(POLL_MS));
  it('stops after a while with no input, so the database can sleep', () =>
    expect(pollInterval(now - IDLE_AFTER_MS - 1, now)).toBe(false));
  it('polls every 2 minutes and goes idle after 10', () => {
    expect(POLL_MS).toBe(120_000);
    expect(IDLE_AFTER_MS).toBe(600_000);
  });
});
