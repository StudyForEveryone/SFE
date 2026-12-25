import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, login, resetDb } from './helpers';

describe('notifications (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
  let author: { token: string; userId: string };
  let fanA: { token: string };
  let fanB: { token: string };
  let postId: string;

  const list = async (token = author.token) => (await http().get('/api/v1/notifications').set(auth(token)).expect(200)).body.items;
  const unread = async (token = author.token) =>
    (await http().get('/api/v1/notifications/unread-count').set(auth(token)).expect(200)).body.count;
  const like = (token: string, id = postId) => http().put(`/api/v1/posts/${id}/like`).set(auth(token)).expect(204);
  const unlike = (token: string, id = postId) => http().delete(`/api/v1/posts/${id}/like`).set(auth(token)).expect(204);
  const comment = async (token: string, body: string, id = postId) =>
    (await http().post(`/api/v1/posts/${id}/comments`).set(auth(token)).send({ body }).expect(201)).body;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await app.close();
  });
  beforeEach(async () => {
    await resetDb(app);
    author = await login(app, 'writer_kim');
    fanA = await login(app, 'fan_aaa');
    fanB = await login(app, 'fan_bbb');
    const res = await http()
      .post('/api/v1/posts')
      .set(auth(author.token))
      .send({ body: '오늘 점심 뭐 먹지\n두 번째 줄' })
      .expect(201);
    postId = res.body.id;
  });

  it('requires login', async () => {
    await http().get('/api/v1/notifications').expect(401);
    await http().get('/api/v1/notifications/unread-count').expect(401);
    await http().post('/api/v1/notifications/read').send({ before: new Date().toISOString() }).expect(401);
  });

  it('groups likes per post, newest liker first, with the post first line', async () => {
    await like(fanA.token);
    await like(fanB.token);
    const items = await list();
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      type: 'LIKE',
      post: { id: postId, excerpt: '오늘 점심 뭐 먹지' },
      actorCount: 2,
      unread: true,
    });
    expect(items[0].actors.map((a: { handle: string }) => a.handle)).toEqual(['fan_bbb', 'fan_aaa']);
    expect(await unread()).toBe(2);
  });

  it('lists each comment with an excerpt', async () => {
    await comment(fanA.token, 'ㅋㅋㅋ 이거 나임');
    const items = await list();
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      type: 'COMMENT',
      post: { id: postId },
      actor: { handle: 'fan_aaa' },
      commentExcerpt: 'ㅋㅋㅋ 이거 나임',
      unread: true,
    });
  });

  it('like → unlike → like leaves at most one notification', async () => {
    await like(fanA.token);
    await unlike(fanA.token);
    expect(await list()).toEqual([]);
    expect(await unread()).toBe(0);
    await like(fanA.token);
    await unlike(fanA.token);
    await like(fanA.token);
    expect(await unread()).toBe(1);
    expect((await list())[0].actorCount).toBe(1);
  });

  it('never notifies people about their own actions', async () => {
    await like(author.token);
    await comment(author.token, '셀프 댓글');
    expect(await list()).toEqual([]);
    expect(await unread()).toBe(0);
  });

  it('drops notifications for deleted comments and deleted posts', async () => {
    const c = await comment(fanA.token, '지울 댓글');
    await like(fanB.token);
    await http().delete(`/api/v1/comments/${c.id}`).set(auth(fanA.token)).expect(204);
    expect((await list()).map((n: { type: string }) => n.type)).toEqual(['LIKE']);
    expect(await unread()).toBe(1);
    await http().delete(`/api/v1/posts/${postId}`).set(auth(author.token)).expect(204);
    expect(await list()).toEqual([]);
    expect(await unread()).toBe(0);
  });

  it("shows only the recipient's own notifications", async () => {
    await like(fanA.token);
    expect(await list(fanB.token)).toEqual([]);
    expect(await unread(fanB.token)).toBe(0);
  });

  const markRead = (before: string) =>
    http().post('/api/v1/notifications/read').set(auth(author.token)).send({ before }).expect(204);

  it('mark read needs the cutoff the user saw', async () => {
    await http().post('/api/v1/notifications/read').set(auth(author.token)).send({}).expect(400);
  });

  it('mark read only covers what the user saw (up to the cutoff)', async () => {
    await like(fanA.token);
    const seen = await list();
    await comment(fanB.token, '보기 전에 온 댓글');
    await markRead(seen[0].createdAt);
    expect(await unread()).toBe(1);
    expect((await list()).map((n: { type: string; unread: boolean }) => [n.type, n.unread])).toEqual([
      ['COMMENT', true],
      ['LIKE', false],
    ]);
  });

  it('mark read: counts only notifications that arrive afterwards', async () => {
    await like(fanA.token);
    await markRead((await list())[0].createdAt);
    expect(await unread()).toBe(0);
    expect((await list())[0].unread).toBe(false);
    await comment(fanB.token, '새 댓글');
    expect(await unread()).toBe(1);
    const items = await list();
    expect(items.map((n: { type: string; unread: boolean }) => [n.type, n.unread])).toEqual([
      ['COMMENT', true],
      ['LIKE', false],
    ]);
  });

  it('forgets notifications older than 30 days', async () => {
    await like(fanA.token);
    const prisma = app.get(PrismaService);
    await prisma.notification.updateMany({ data: { createdAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000) } });
    expect(await unread()).toBe(0);
    expect(await list()).toEqual([]);
    expect(await prisma.notification.count()).toBe(0);
  });
});
