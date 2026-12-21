import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { CRON_TOKEN_VERIFIER, type CronTokenVerifier } from '../src/trending/cron.guard';
import { TrendingService } from '../src/trending/trending.service';
import { YOUTUBE_CLIENT, type YoutubeClient, type YoutubeVideo } from '../src/trending/youtube.client';
import { createTestApp, login, resetDb } from './helpers';

const vid = (id: string, over: Partial<YoutubeVideo> = {}): YoutubeVideo => ({
  id,
  title: `영상 ${id}`,
  channelTitle: 'ch',
  thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  viewCount: 1000,
  publishedAt: '2026-12-20T00:00:00.000Z',
  ageRestricted: false,
  embeddable: true,
  regionRestriction: {},
  ...over,
});

/** 출처별로 돌려줄 영상(또는 던질 에러)을 테스트마다 바꾼다. */
const yt = {
  popular: [] as YoutubeVideo[] | Error,
  memes: [] as YoutubeVideo[] | Error,
  calls: 0,
};
const fakeYoutube: YoutubeClient = {
  async popular() {
    yt.calls++;
    if (yt.popular instanceof Error) throw yt.popular;
    return yt.popular;
  },
  async memes() {
    yt.calls++;
    if (yt.memes instanceof Error) throw yt.memes;
    return yt.memes;
  },
};
/** 'good' = 스케줄러 계정, 'other' = 다른 계정, 그 외 = 검증 실패. */
const fakeVerifier: CronTokenVerifier = {
  async verify(token: string) {
    if (token === 'good') return { email: 'sched@x', emailVerified: true };
    if (token === 'other') return { email: 'evil@x', emailVerified: true };
    throw new Error('bad token');
  },
};

describe('trending (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
  const refresh = (token = 'good') => http().post('/api/v1/trending/refresh').set(auth(token));
  const ids = (res: request.Response) => res.body.items.map((v: { youtubeId: string }) => v.youtubeId);

  beforeAll(async () => {
    process.env.YOUTUBE_API_KEY = 'k';
    process.env.CRON_AUDIENCE = 'aud';
    process.env.CRON_SERVICE_ACCOUNT = 'sched@x';
    app = await createTestApp([
      { token: YOUTUBE_CLIENT, value: fakeYoutube },
      { token: CRON_TOKEN_VERIFIER, value: fakeVerifier },
    ]);
  });
  beforeEach(async () => {
    await resetDb(app);
    yt.popular = [vid('p1'), vid('p2', { viewCount: 3_000_000_000 })];
    yt.memes = [vid('m1'), vid('m2')];
    yt.calls = 0;
  });
  afterAll(async () => {
    delete process.env.YOUTUBE_API_KEY;
    delete process.env.CRON_AUDIENCE;
    delete process.env.CRON_SERVICE_ACCOUNT;
    await app.close();
  });

  it('refresh is 404 without a valid scheduler token and never calls YouTube', async () => {
    const user = await login(app, 'someone');
    await http().post('/api/v1/trending/refresh').expect(404);
    await refresh('bad').expect(404);
    await refresh('other').expect(404);
    await refresh(user.token).expect(404);
    expect(yt.calls).toBe(0);
  });

  it('refresh is 404 when the YouTube key is not configured', async () => {
    delete process.env.YOUTUBE_API_KEY;
    try {
      await refresh().expect(404);
      expect(yt.calls).toBe(0);
    } finally {
      process.env.YOUTUBE_API_KEY = 'k';
    }
  });

  it('stores both sources in rank order and lists them publicly', async () => {
    const res = await refresh().expect(200);
    expect(res.body).toEqual({ MEME: 'ok', POPULAR: 'ok' });

    const popular = await http().get('/api/v1/trending/videos?source=POPULAR').expect(200);
    expect(popular.body.source).toBe('POPULAR');
    expect(popular.body.refreshedAt).toEqual(expect.any(String));
    expect(ids(popular)).toEqual(['p1', 'p2']);
    expect(popular.body.items[1]).toMatchObject({ rank: 2, viewCount: 3_000_000_000, hidden: false, title: '영상 p2' });

    const memes = await http().get('/api/v1/trending/videos').expect(200);
    expect(memes.body.source).toBe('MEME');
    expect(ids(memes)).toEqual(['m1', 'm2']);
  });

  it('lists nothing before the first refresh', async () => {
    const res = await http().get('/api/v1/trending/videos?source=POPULAR').expect(200);
    expect(res.body).toEqual({ source: 'POPULAR', refreshedAt: null, items: [] });
  });

  it('never stores age-restricted, non-embeddable or KR-blocked videos', async () => {
    yt.popular = [
      vid('ok1'),
      vid('age', { ageRestricted: true }),
      vid('noembed', { embeddable: false }),
      vid('blocked', { regionRestriction: { blocked: ['KR'] } }),
      vid('elsewhere', { regionRestriction: { allowed: ['US'] } }),
    ];
    yt.memes = [vid('age2', { ageRestricted: true }), vid('ok2')];
    await refresh().expect(200);
    expect(ids(await http().get('/api/v1/trending/videos?source=POPULAR'))).toEqual(['ok1']);
    expect(ids(await http().get('/api/v1/trending/videos?source=MEME'))).toEqual(['ok2']);
    expect(await app.get(PrismaService).trendingVideo.count()).toBe(2);
  });

  it('keeps the previous list of a source that fails, and updates the other', async () => {
    await refresh().expect(200);
    yt.popular = new Error('quota exceeded');
    yt.memes = [vid('m9')];
    const res = await refresh().expect(200);
    expect(res.body).toEqual({ MEME: 'ok', POPULAR: 'failed' });
    expect(ids(await http().get('/api/v1/trending/videos?source=POPULAR'))).toEqual(['p1', 'p2']);
    expect(ids(await http().get('/api/v1/trending/videos?source=MEME'))).toEqual(['m9']);
  });

  it('answers 503 when every source fails, so the scheduler retries and records the failure', async () => {
    yt.popular = new Error('quota exceeded');
    yt.memes = new Error('quota exceeded');
    const res = await refresh().expect(503);
    expect(res.body.error.code).toBe('TRENDING_REFRESH_FAILED');
  });

  it('keeps only Korean memes, but any popular video', async () => {
    yt.memes = [vid('m1'), vid('en', { title: '#goviral #meme' }), vid('ch', { title: 'funny', channelTitle: '웃음채널' })];
    yt.popular = [vid('p1', { title: 'MV teaser' })];
    await refresh().expect(200);
    expect(ids(await http().get('/api/v1/trending/videos?source=MEME'))).toEqual(['m1', 'ch']);
    expect(ids(await http().get('/api/v1/trending/videos?source=POPULAR'))).toEqual(['p1']);
  });

  it('shows only the latest refresh of each source', async () => {
    await refresh().expect(200);
    yt.popular = [vid('p2'), vid('p3')];
    await refresh().expect(200);
    expect(ids(await http().get('/api/v1/trending/videos?source=POPULAR'))).toEqual(['p2', 'p3']);
  });

  it('admin hide: gone for everyone else, flagged for admins, sticky across refreshes and sources', async () => {
    const admin = await login(app, 'boss', 'ADMIN');
    const user = await login(app, 'viewer');
    await refresh().expect(200);

    await http().put('/api/v1/trending/videos/p1/hidden').set(auth(user.token)).expect(403);
    await http().put('/api/v1/trending/videos/p1/hidden').set(auth(admin.token)).expect(204);
    await http().put('/api/v1/trending/videos/p1/hidden').set(auth(admin.token)).expect(204); // 멱등

    expect(ids(await http().get('/api/v1/trending/videos?source=POPULAR'))).toEqual(['p2']);
    expect(ids(await http().get('/api/v1/trending/videos?source=POPULAR').set(auth(user.token)))).toEqual(['p2']);
    const asAdmin = await http().get('/api/v1/trending/videos?source=POPULAR').set(auth(admin.token)).expect(200);
    expect(asAdmin.body.items.map((v: { youtubeId: string; hidden: boolean }) => [v.youtubeId, v.hidden])).toEqual([
      ['p1', true],
      ['p2', false],
    ]);

    // 다시 수집돼도, 다른 출처로 들어와도 숨김
    yt.memes = [vid('p1'), vid('m1')];
    await refresh().expect(200);
    expect(ids(await http().get('/api/v1/trending/videos?source=POPULAR'))).toEqual(['p2']);
    expect(ids(await http().get('/api/v1/trending/videos?source=MEME'))).toEqual(['m1']);

    await http().delete('/api/v1/trending/videos/p1/hidden').set(auth(user.token)).expect(403);
    await http().delete('/api/v1/trending/videos/p1/hidden').set(auth(admin.token)).expect(204);
    expect(ids(await http().get('/api/v1/trending/videos?source=POPULAR'))).toEqual(['p1', 'p2']);
  });

  it('deletes videos not seen for 7 days but keeps the hidden list', async () => {
    const admin = await login(app, 'boss', 'ADMIN');
    await refresh().expect(200);
    await http().put('/api/v1/trending/videos/p1/hidden').set(auth(admin.token)).expect(204);

    yt.popular = [vid('fresh')];
    yt.memes = [];
    const later = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000);
    await app.get(TrendingService).refresh(later);

    const prisma = app.get(PrismaService);
    const left = await prisma.trendingVideo.findMany({ select: { youtubeId: true } });
    expect(left.map((r) => r.youtubeId)).toEqual(['fresh']);
    expect(await prisma.hiddenTrendingVideo.count()).toBe(1);
  });

  describe('SFE memes (GET /trending/posts)', () => {
    it('lists recent posts with a YouTube link by likes, max 20, excluding old, deleted and link-less posts', async () => {
      const a = await login(app, 'writer_a');
      const fans = await Promise.all(['fan_1', 'fan_2', 'fan_3'].map((h) => login(app, h)));
      const post = async (body: string, youtubeUrl?: string) =>
        (await http().post('/api/v1/posts').set(auth(a.token)).send({ body, youtubeUrl }).expect(201)).body.id as string;

      const low = await post('low', 'https://youtu.be/low');
      const top = await post('top', 'https://youtu.be/top');
      await post('no link');
      const old = await post('old', 'https://youtu.be/old');
      const gone = await post('gone', 'https://youtu.be/gone');
      for (const f of fans) await http().put(`/api/v1/posts/${top}/like`).set(auth(f.token)).expect(204);
      await http().put(`/api/v1/posts/${old}/like`).set(auth(fans[0].token)).expect(204);
      const prisma = app.get(PrismaService);
      await prisma.post.update({ where: { id: old }, data: { createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000) } });
      await http().delete(`/api/v1/posts/${gone}`).set(auth(a.token)).expect(204);

      const res = await http().get('/api/v1/trending/posts').set(auth(fans[0].token)).expect(200);
      expect(res.body.map((p: { id: string }) => p.id)).toEqual([top, low]);
      expect(res.body[0]).toMatchObject({ likeCount: 3, likedByMe: true });

      for (let i = 0; i < 22; i++) await post(`bulk ${i}`, 'https://youtu.be/bulk');
      const many = await http().get('/api/v1/trending/posts').expect(200);
      expect(many.body).toHaveLength(20);
      expect(many.body[0].id).toBe(top);
    });
  });
});
