import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { BATTLE_CLOCK, type Clock } from '../src/battles/clock';
import { CRON_TOKEN_VERIFIER, type CronTokenVerifier } from '../src/cron/cron.guard';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, login, resetDb } from './helpers';

const kst = (s: string) => new Date(`${s}+09:00`);
const clock = { current: kst('2026-12-30T12:00:00') };
const fakeClock: Clock = { now: () => clock.current };
const fakeVerifier: CronTokenVerifier = {
  async verify(token: string) {
    if (token === 'good') return { email: 'sched@x', emailVerified: true };
    throw new Error('bad token');
  },
};

describe('weekly meme battle (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
  let admin: { token: string };
  let userA: { token: string; userId: string };
  let userB: { token: string; userId: string };

  const createTopic = (startsOn = '2026-12-28', token = admin.token) =>
    http().post('/api/v1/battles/topics').set(auth(token)).send({ startsOn, title: '월요일 아침 9시의 나', description: '한 줄 드립으로 승부' });
  const enter = (token: string, body: string) => http().post('/api/v1/battles/current/entries').set(auth(token)).send({ body });
  const current = (token?: string) => {
    const req = http().get('/api/v1/battles/current');
    return (token ? req.set(auth(token)) : req).expect(200);
  };
  const like = (token: string, id: string) => http().put(`/api/v1/posts/${id}/like`).set(auth(token)).expect(204);
  const close = (token = 'good') => http().post('/api/v1/battles/close').set(auth(token));
  const notifications = async (token: string) =>
    (await http().get('/api/v1/notifications').set(auth(token)).expect(200)).body.items;

  beforeAll(async () => {
    process.env.CRON_AUDIENCE = 'aud';
    process.env.CRON_SERVICE_ACCOUNT = 'sched@x';
    process.env.YOUTUBE_API_KEY = 'k';
    app = await createTestApp([
      { token: BATTLE_CLOCK, value: fakeClock },
      { token: CRON_TOKEN_VERIFIER, value: fakeVerifier },
    ]);
  });
  afterAll(async () => {
    await app.close();
  });
  beforeEach(async () => {
    await resetDb(app);
    clock.current = kst('2026-12-30T12:00:00');
    admin = await login(app, 'sfe_admin', 'ADMIN');
    userA = await login(app, 'battle_aaa');
    userB = await login(app, 'battle_bbb');
  });

  describe('topics (admin)', () => {
    it('lets only admins create and list topics', async () => {
      await createTopic('2026-12-28', userA.token).expect(403);
      await http().get('/api/v1/battles/topics').set(auth(userA.token)).expect(403);
      const res = await createTopic().expect(201);
      expect(res.body).toMatchObject({ title: '월요일 아침 9시의 나', year: 2026, week: 53, entryCount: 0, closed: false });
      expect(res.body.startsAt).toBe(kst('2026-12-28T00:00:00').toISOString());
      expect(res.body.endsAt).toBe(kst('2027-01-04T00:00:00').toISOString());
      const list = await http().get('/api/v1/battles/topics').set(auth(admin.token)).expect(200);
      expect(list.body).toHaveLength(1);
    });

    it('rejects a second topic for the same week and non-Monday dates', async () => {
      await createTopic().expect(201);
      await createTopic().expect(409);
      await createTopic('2026-12-29').expect(400);
    });

    it('deletes only topics that have not started', async () => {
      const started = await createTopic('2026-12-28').expect(201);
      const upcoming = await createTopic('2027-01-04').expect(201);
      await http().delete(`/api/v1/battles/topics/${upcoming.body.id}`).set(auth(userA.token)).expect(403);
      await http().delete(`/api/v1/battles/topics/${started.body.id}`).set(auth(admin.token)).expect(409);
      await http().delete(`/api/v1/battles/topics/${upcoming.body.id}`).set(auth(admin.token)).expect(204);
    });
  });

  describe('entries', () => {
    it('shows "no battle" when there is no topic this week', async () => {
      const res = await current();
      expect(res.body).toMatchObject({ topic: null, entries: [], myEntryCount: 0, lastWinner: null });
      await enter(userA.token, '드립').expect(404);
    });

    it('takes up to 3 entries per person, ranked by likes then by who posted first', async () => {
      await createTopic().expect(201);
      const a1 = (await enter(userA.token, '알람 5개 맞췄는데 6번째 알람이 엄마').expect(201)).body;
      const b1 = (await enter(userB.token, '눈은 떴는데 영혼은 침대').expect(201)).body;
      await enter(userA.token, '두 번째').expect(201);
      await enter(userA.token, '세 번째').expect(201);
      const fourth = await enter(userA.token, '네 번째').expect(400);
      expect(fourth.body.error.code).toBe('BATTLE_ENTRY_LIMIT');

      await like(userB.token, a1.id);
      await like(admin.token, b1.id);
      await like(userA.token, b1.id);
      const res = await current(userA.token);
      expect(res.body.myEntryCount).toBe(3);
      expect(res.body.topic.entryCount).toBe(4);
      expect(res.body.entries.map((p: { body: string }) => p.body).slice(0, 2)).toEqual([
        '눈은 떴는데 영혼은 침대',
        '알람 5개 맞췄는데 6번째 알람이 엄마',
      ]);
      expect(a1.inBattle).toBe(true);
    });

    it('shows entries in the normal feed marked as battle posts', async () => {
      await createTopic().expect(201);
      await enter(userA.token, '피드에도 보이는 드립').expect(201);
      await http().post('/api/v1/posts').set(auth(userA.token)).send({ body: '그냥 글' }).expect(201);
      const feed = await http().get('/api/v1/posts').expect(200);
      expect(feed.body.items.map((p: { body: string; inBattle: boolean }) => [p.body, p.inBattle])).toEqual([
        ['그냥 글', false],
        ['피드에도 보이는 드립', true],
      ]);
    });

    it('accepts entries until Sunday 23:59:59 KST and refuses them at Monday 00:00', async () => {
      await createTopic().expect(201);
      clock.current = kst('2027-01-03T23:59:59');
      await enter(userA.token, '막차').expect(201);
      clock.current = kst('2027-01-04T00:00:00');
      await enter(userB.token, '늦음').expect(404);
    });

    it('rejects entries over 100 characters', async () => {
      await createTopic().expect(201);
      await enter(userA.token, '가'.repeat(101)).expect(400);
    });
  });

  describe('closing', () => {
    async function playWeek() {
      await createTopic().expect(201);
      const a = (await enter(userA.token, '우승할 드립').expect(201)).body;
      const b = (await enter(userB.token, '아쉬운 드립').expect(201)).body;
      await like(userB.token, a.id);
      clock.current = kst('2027-01-04T00:05:00');
      return { a, b };
    }

    it('refuses the close endpoint without the scheduler token', async () => {
      await close('bad').expect(404);
    });

    it('picks the most-liked entry, crowns its author and notifies every participant once', async () => {
      const { a } = await playWeek();
      await Promise.all([close().expect(200), close().expect(200), current()]);

      const res = await current();
      expect(res.body.topic).toBeNull();
      expect(res.body.lastWinner.post.id).toBe(a.id);
      expect(res.body.lastWinner.topic.closed).toBe(true);
      expect(res.body.lastWinner.post.author.crowned).toBe(true);
      const profile = await http().get('/api/v1/users/battle_aaa').expect(200);
      expect(profile.body.crowned).toBe(true);

      const forA = await notifications(userA.token);
      const forB = await notifications(userB.token);
      expect(forA.filter((n: { type: string }) => n.type === 'BATTLE_RESULT')).toEqual([
        expect.objectContaining({ topicTitle: '월요일 아침 9시의 나', won: true, post: expect.objectContaining({ id: a.id }) }),
      ]);
      expect(forB.filter((n: { type: string }) => n.type === 'BATTLE_RESULT')).toEqual([
        expect.objectContaining({ won: false, winner: expect.objectContaining({ handle: 'battle_aaa' }) }),
      ]);
      expect(await notifications(admin.token)).toEqual([]);
    });

    it('closes late on the next visit if the scheduler never ran', async () => {
      const { a } = await playWeek();
      const res = await current();
      expect(res.body.lastWinner.post.id).toBe(a.id);
      expect((await notifications(userB.token)).map((n: { type: string }) => n.type)).toEqual(['BATTLE_RESULT']);
    });

    it('closes a week with no entries without a winner', async () => {
      await createTopic().expect(201);
      clock.current = kst('2027-01-04T00:05:00');
      await close().expect(200);
      const res = await current();
      expect(res.body.topic).toBeNull();
      expect(res.body.lastWinner).toBeNull();
      const winners = await http().get('/api/v1/battles/winners').expect(200);
      expect(winners.body).toEqual([]);
    });

    it('lists past winners in the hall of fame and drops the crown after it expires', async () => {
      const { a } = await playWeek();
      await close().expect(200);
      const winners = await http().get('/api/v1/battles/winners').expect(200);
      expect(winners.body.map((w: { post: { id: string } }) => w.post.id)).toEqual([a.id]);

      await app.get(PrismaService).user.update({ where: { id: userA.userId }, data: { crownUntil: new Date(Date.now() - 1000) } });
      const profile = await http().get('/api/v1/users/battle_aaa').expect(200);
      expect(profile.body.crowned).toBe(false);
    });
  });
});
