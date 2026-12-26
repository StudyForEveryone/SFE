import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { ADMIN_CLOCK } from '../src/admin/admin.service';
import type { Clock } from '../src/battles/clock';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, login, resetDb } from './helpers';

const kst = (s: string) => new Date(`${s}+09:00`);
const clock = { current: kst('2026-12-30T15:00:00') };
const fakeClock: Clock = { now: () => clock.current };

describe('admin (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const http = () => request(app.getHttpServer());
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
  let admin: { token: string; userId: string };

  beforeAll(async () => {
    app = await createTestApp([{ token: ADMIN_CLOCK, value: fakeClock }]);
    prisma = app.get(PrismaService);
  });
  afterAll(async () => {
    await app.close();
  });
  beforeEach(async () => {
    await resetDb(app);
    admin = await login(app, 'sfe_admin', 'ADMIN');
    await prisma.user.update({ where: { id: admin.userId }, data: { createdAt: kst('2026-12-01T10:00:00') } });
  });

  const member = async (handle: string, joined: string, displayName = handle) => {
    const u = await login(app, handle);
    await prisma.user.update({ where: { id: u.userId }, data: { createdAt: kst(joined), displayName } });
    return u;
  };
  const post = async (authorId: string, at: string, deleted = false) =>
    prisma.post.create({
      data: { authorId, body: '글', createdAt: kst(at), deletedAt: deleted ? kst(at) : null },
    });

  it('is only for admins', async () => {
    const user = await member('plain_user', '2026-12-29T10:00:00');
    for (const path of ['/api/v1/admin/stats', '/api/v1/admin/users']) {
      await http().get(path).expect(401);
      await http().get(path).set(auth(user.token)).expect(403);
    }
  });

  it('counts members, posts and today’s activity in Korean time', async () => {
    const a = await member('today_a', '2026-12-30T00:10:00'); // 오늘(한국) 0시 10분
    await member('today_b', '2026-12-30T14:00:00');
    await member('yesterday', '2026-12-29T23:50:00');
    await member('last_week', '2026-12-26T12:00:00');

    await post(a.userId, '2026-12-30T09:00:00');
    await post(a.userId, '2026-12-25T09:00:00');
    await post(a.userId, '2026-12-25T09:00:00', true); // 삭제 글은 안 셈
    const old = await post(a.userId, '2026-12-20T09:00:00'); // 이전 7일

    await prisma.like.create({ data: { userId: a.userId, postId: old.id, createdAt: kst('2026-12-30T08:00:00') } });
    await prisma.like.create({ data: { userId: admin.userId, postId: old.id, createdAt: kst('2026-12-29T23:00:00') } });
    await prisma.comment.create({ data: { authorId: a.userId, postId: old.id, body: 'ㅋㅋ', createdAt: kst('2026-12-30T01:00:00') } });

    const res = await http().get('/api/v1/admin/stats').set(auth(admin.token)).expect(200);
    expect(res.body).toEqual({
      totalUsers: 5,
      newUsersToday: 2,
      postsLast7Days: 2,
      postsPrev7Days: 1,
      likesToday: 1,
      commentsToday: 1,
      signupsLast7Days: [
        { date: '2026-12-24', count: 0 },
        { date: '2026-12-25', count: 0 },
        { date: '2026-12-26', count: 1 },
        { date: '2026-12-27', count: 0 },
        { date: '2026-12-28', count: 0 },
        { date: '2026-12-29', count: 1 },
        { date: '2026-12-30', count: 2 },
      ],
    });
  });

  it('lists members newest first with their live post count, no email', async () => {
    const a = await member('mango_daily', '2026-12-28T10:00:00', '망고');
    await member('run_with_jun', '2026-12-29T10:00:00', '준');
    await post(a.userId, '2026-12-29T09:00:00');
    await post(a.userId, '2026-12-29T09:00:00', true);

    const res = await http().get('/api/v1/admin/users').set(auth(admin.token)).expect(200);
    expect(res.body.items.map((u: { handle: string }) => u.handle)).toEqual(['run_with_jun', 'mango_daily', 'sfe_admin']);
    expect(res.body.items[1]).toEqual({
      handle: 'mango_daily',
      displayName: '망고',
      role: 'USER',
      provider: 'DEV',
      crowned: false,
      postCount: 1,
      createdAt: kst('2026-12-28T10:00:00').toISOString(),
    });
    expect(res.body.items[2].role).toBe('ADMIN');
    expect(res.body.nextCursor).toBeNull();
  });

  it('sorts by most posts', async () => {
    const a = await member('one_post', '2026-12-28T10:00:00');
    const b = await member('two_posts', '2026-12-27T10:00:00');
    await post(a.userId, '2026-12-29T09:00:00');
    await post(b.userId, '2026-12-29T09:00:00');
    await post(b.userId, '2026-12-29T10:00:00');
    const res = await http().get('/api/v1/admin/users?sort=posts').set(auth(admin.token)).expect(200);
    expect(res.body.items.map((u: { handle: string }) => u.handle)).toEqual(['two_posts', 'one_post', 'sfe_admin']);
  });

  it('searches by handle or name, ignoring case', async () => {
    await member('mango_daily', '2026-12-28T10:00:00', '망고');
    await member('run_with_jun', '2026-12-29T10:00:00', '준');
    const byHandle = await http().get('/api/v1/admin/users?q=MANGO').set(auth(admin.token)).expect(200);
    expect(byHandle.body.items.map((u: { handle: string }) => u.handle)).toEqual(['mango_daily']);
    const byName = await http().get(`/api/v1/admin/users?q=${encodeURIComponent('준')}`).set(auth(admin.token)).expect(200);
    expect(byName.body.items.map((u: { handle: string }) => u.handle)).toEqual(['run_with_jun']);
  });

  it('pages 30 members at a time', async () => {
    await prisma.user.createMany({
      data: Array.from({ length: 34 }, (_, i) => ({
        handle: `bulk_${String(i).padStart(2, '0')}`,
        displayName: `회원${i}`,
        provider: 'GOOGLE' as const,
        providerId: `g${i}`,
        createdAt: new Date(kst('2026-12-29T00:00:00').getTime() + i * 60_000),
      })),
    });
    const first = await http().get('/api/v1/admin/users').set(auth(admin.token)).expect(200);
    expect(first.body.items).toHaveLength(30);
    expect(first.body.items[0].handle).toBe('bulk_33');
    expect(first.body.nextCursor).toBe('30');
    const second = await http().get('/api/v1/admin/users?cursor=30').set(auth(admin.token)).expect(200);
    expect(second.body.items.map((u: { handle: string }) => u.handle)).toEqual(['bulk_03', 'bulk_02', 'bulk_01', 'bulk_00', 'sfe_admin']);
    expect(second.body.nextCursor).toBeNull();
    expect(second.body.items[0].provider).toBe('GOOGLE');
  });
});
