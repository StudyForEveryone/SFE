import { describe, expect, it } from 'vitest';
import { createInFlightGuard } from './in-flight';

describe('createInFlightGuard', () => {
  it('ignores a second run for the same key while the first is pending', async () => {
    const guard = createInFlightGuard();
    let release!: () => void;
    const calls: string[] = [];
    const first = guard.run('like:p1', () => new Promise<void>((r) => { calls.push('first'); release = r; }));
    const second = guard.run('like:p1', async () => { calls.push('second'); });
    expect(await second).toBe(false);
    release();
    expect(await first).toBe(true);
    expect(calls).toEqual(['first']);
  });

  it('allows the key again after settle (even on error) and runs other keys in parallel', async () => {
    const guard = createInFlightGuard();
    await expect(guard.run('k', async () => { throw new Error('x'); })).rejects.toThrow('x');
    expect(await guard.run('k', async () => {})).toBe(true);
    let release!: () => void;
    const a = guard.run('a', () => new Promise<void>((r) => (release = r)));
    expect(await guard.run('b', async () => {})).toBe(true);
    release();
    await a;
  });
});
