import { describe, expect, it, vi } from 'vitest';
import { ApiClientError, createApiClient } from './client.js';

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('createApiClient', () => {
  it('sends bearer token and parses JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(200, { id: 'u1', handle: 'abc', displayName: 'A', bio: null, role: 'USER' }),
    );
    const api = createApiClient({ baseUrl: 'http://x/api/v1', getAccessToken: () => 'tok', fetch: fetchMock });
    const me = await api.getMe();
    expect(me.handle).toBe('abc');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://x/api/v1/me');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer tok');
  });

  it('retries once after 401 when onUnauthorized returns true', async () => {
    let token = 'old';
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(401, { error: { code: 'UNAUTHORIZED', message: 'x' } }))
      .mockResolvedValueOnce(jsonResponse(200, { items: [], nextCursor: null }));
    const api = createApiClient({
      baseUrl: 'http://x/api/v1',
      getAccessToken: () => token,
      onUnauthorized: async () => {
        token = 'new';
        return true;
      },
      fetch: fetchMock,
    });
    const page = await api.getFeed({});
    expect(page.items).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(new Headers(fetchMock.mock.calls[1][1].headers).get('authorization')).toBe('Bearer new');
  });

  it('throws ApiClientError(401) when onUnauthorized returns false', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(401, { error: { code: 'UNAUTHORIZED', message: 'nope' } }));
    const api = createApiClient({
      baseUrl: 'http://x/api/v1',
      getAccessToken: () => 'tok',
      onUnauthorized: async () => false,
      fetch: fetchMock,
    });
    await expect(api.getMe()).rejects.toMatchObject({ status: 401, code: 'UNAUTHORIZED' });
    await expect(api.getMe()).rejects.toBeInstanceOf(ApiClientError);
  });

  it('builds feed query string and handles 204', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { items: [], nextCursor: null }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const api = createApiClient({ baseUrl: 'http://x/api/v1', getAccessToken: () => null, fetch: fetchMock });
    await api.getFeed({ cursor: 'c1', limit: 10 });
    expect(fetchMock.mock.calls[0][0]).toBe('http://x/api/v1/posts?cursor=c1&limit=10');
    await expect(api.unlike('p1')).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[1][1].method).toBe('DELETE');
  });

  it('calls the trending endpoints', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { source: 'POPULAR', refreshedAt: null, items: [] }))
      .mockResolvedValueOnce(jsonResponse(200, []))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const api = createApiClient({ baseUrl: 'http://x/api/v1', getAccessToken: () => 't', fetch: fetchMock });
    await api.getTrendingVideos('POPULAR');
    await api.getTrendingPosts();
    await api.hideTrendingVideo('a b');
    await api.unhideTrendingVideo('a b');
    const calls = fetchMock.mock.calls.map(([url, init]) => `${init.method} ${url}`);
    expect(calls).toEqual([
      'GET http://x/api/v1/trending/videos?source=POPULAR',
      'GET http://x/api/v1/trending/posts',
      'PUT http://x/api/v1/trending/videos/a%20b/hidden',
      'DELETE http://x/api/v1/trending/videos/a%20b/hidden',
    ]);
  });

  it('calls the notification endpoints', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { items: [] }))
      .mockResolvedValueOnce(jsonResponse(200, { count: 3 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const api = createApiClient({ baseUrl: 'http://x/api/v1', getAccessToken: () => 't', fetch: fetchMock });
    expect(await api.getNotifications()).toEqual({ items: [] });
    expect(await api.getUnreadNotificationCount()).toEqual({ count: 3 });
    await api.markNotificationsRead('2026-12-25T00:00:00.000Z');
    const calls = fetchMock.mock.calls.map(([url, init]) => `${init.method} ${url}`);
    expect(calls).toEqual([
      'GET http://x/api/v1/notifications',
      'GET http://x/api/v1/notifications/unread-count',
      'POST http://x/api/v1/notifications/read',
    ]);
    expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({ before: '2026-12-25T00:00:00.000Z' });
  });

  it('calls the battle endpoints', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { topic: null, entries: [], myEntryCount: 0, lastWinner: null }))
      .mockResolvedValueOnce(jsonResponse(201, { id: 'p1' }))
      .mockResolvedValueOnce(jsonResponse(200, []))
      .mockResolvedValueOnce(jsonResponse(200, []))
      .mockResolvedValueOnce(jsonResponse(201, { id: 't1' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const api = createApiClient({ baseUrl: 'http://x/api/v1', getAccessToken: () => 't', fetch: fetchMock });
    await api.getCurrentBattle();
    await api.createBattleEntry({ body: '드립' });
    await api.getBattleWinners();
    await api.getBattleTopics();
    await api.createBattleTopic({ startsOn: '2026-12-28', title: '주제' });
    await api.deleteBattleTopic('t 1');
    const calls = fetchMock.mock.calls.map(([url, init]) => `${init.method} ${url}`);
    expect(calls).toEqual([
      'GET http://x/api/v1/battles/current',
      'POST http://x/api/v1/battles/current/entries',
      'GET http://x/api/v1/battles/winners',
      'GET http://x/api/v1/battles/topics',
      'POST http://x/api/v1/battles/topics',
      'DELETE http://x/api/v1/battles/topics/t%201',
    ]);
  });
});
