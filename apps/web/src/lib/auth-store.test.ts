import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAccessToken, refreshTokens } from './auth-store';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('refreshTokens', () => {
  it('retries with the newer token when another tab rotated it first', async () => {
    localStorage.setItem('sfe.refresh', 'old');
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const { refreshToken } = JSON.parse(String(init.body));
      if (refreshToken === 'old') {
        localStorage.setItem('sfe.refresh', 'rotated-by-other-tab'); // 다른 탭이 먼저 회전
        return json(401, { error: { code: 'UNAUTHORIZED', message: 'x' } });
      }
      return json(201, { accessToken: 'acc-2', refreshToken: 'new-2' });
    });
    vi.stubGlobal('fetch', fetchMock);

    expect(await refreshTokens()).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getAccessToken()).toBe('acc-2');
    expect(localStorage.getItem('sfe.refresh')).toBe('new-2');
  });

  it('clears tokens when the stored token itself is rejected', async () => {
    localStorage.setItem('sfe.refresh', 'dead');
    vi.stubGlobal('fetch', vi.fn(async () => json(401, { error: { code: 'UNAUTHORIZED', message: 'x' } })));
    expect(await refreshTokens()).toBe(false);
    expect(localStorage.getItem('sfe.refresh')).toBeNull();
  });
});
