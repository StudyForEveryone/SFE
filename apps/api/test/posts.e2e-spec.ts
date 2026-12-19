import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, login, resetDb } from './helpers';

describe('posts (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(() => resetDb(app));
  afterAll(() => app.close());

  it('requires login to create a post', async () => {
    await http().post('/api/v1/posts').send({ category: 'STUDY', body: 'hi' }).expect(401);
  });

  it('rejects a 501-char body', async () => {
    const { token } = await login(app, 'writer');
    const res = await http()
      .post('/api/v1/posts')
      .set(auth(token))
      .send({ category: 'STUDY', body: 'a'.repeat(501) })
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('created post appears first in the feed for anonymous readers', async () => {
    const { token } = await login(app, 'writer');
    await http().post('/api/v1/posts').set(auth(token)).send({ category: 'STUDY', body: '첫 글' }).expect(201);
    const created = await http()
      .post('/api/v1/posts')
      .set(auth(token))
      .send({ category: 'CAREER', body: '  두번째 글  ', youtubeUrl: 'https://youtu.be/abc' })
      .expect(201);
    expect(created.body).toMatchObject({
      body: '두번째 글',
      category: 'CAREER',
      youtubeUrl: 'https://youtu.be/abc',
      author: { handle: 'writer', role: 'USER' },
      likeCount: 0,
      commentCount: 0,
      likedByMe: false,
      bookmarkedByMe: false,
    });
    const feed = await http().get('/api/v1/posts').expect(200);
    expect(feed.body.items.map((p: { body: string }) => p.body)).toEqual(['두번째 글', '첫 글']);
    expect(feed.body.nextCursor).toBeNull();
  });

  it('filters by category', async () => {
    const { token } = await login(app, 'writer');
    await http().post('/api/v1/posts').set(auth(token)).send({ category: 'STUDY', body: 's' });
    await http().post('/api/v1/posts').set(auth(token)).send({ category: 'ADMISSION', body: 'a' });
    const feed = await http().get('/api/v1/posts?category=ADMISSION').expect(200);
    expect(feed.body.items).toHaveLength(1);
    expect(feed.body.items[0].category).toBe('ADMISSION');
  });

  it('paginates posts sharing the same createdAt without duplicates or gaps', async () => {
    const { userId } = await login(app, 'bulk');
    const createdAt = new Date('2026-12-01T00:00:00Z');
    await app.get(PrismaService).post.createMany({
      data: Array.from({ length: 25 }, (_, i) => ({
        authorId: userId,
        category: 'STUDY' as const,
        body: `post ${i}`,
        createdAt,
      })),
    });
    const seen: string[] = [];
    let cursor: string | null = null;
    let pages = 0;
    do {
      const res: request.Response = await http()
        .get(`/api/v1/posts?limit=10${cursor ? `&cursor=${cursor}` : ''}`)
        .expect(200);
      seen.push(...res.body.items.map((p: { id: string }) => p.id));
      cursor = res.body.nextCursor;
      pages++;
    } while (cursor && pages < 10);
    expect(pages).toBe(3);
    expect(seen).toHaveLength(25);
    expect(new Set(seen).size).toBe(25);
  });

  it('rejects a malformed cursor', async () => {
    const res = await http().get('/api/v1/posts?cursor=garbage').expect(400);
    expect(res.body.error.code).toBe('INVALID_CURSOR');
  });

  it('rejects limit above 50', async () => {
    await http().get('/api/v1/posts?limit=51').expect(400);
  });

  it('GET /posts/:id returns the post, 404 for unknown', async () => {
    const { token } = await login(app, 'writer');
    const { body } = await http().post('/api/v1/posts').set(auth(token)).send({ category: 'STUDY', body: 'x' });
    await http().get(`/api/v1/posts/${body.id}`).expect(200);
    await http().get('/api/v1/posts/does-not-exist').expect(404);
  });

  it('only the author or an ADMIN can delete; deleted posts disappear', async () => {
    const owner = await login(app, 'owner');
    const other = await login(app, 'other');
    const admin = await login(app, 'sfe_admin', 'ADMIN');
    const p1 = (await http().post('/api/v1/posts').set(auth(owner.token)).send({ category: 'STUDY', body: '1' })).body;
    const p2 = (await http().post('/api/v1/posts').set(auth(owner.token)).send({ category: 'STUDY', body: '2' })).body;

    await http().delete(`/api/v1/posts/${p1.id}`).set(auth(other.token)).expect(403);
    await http().delete(`/api/v1/posts/${p1.id}`).set(auth(owner.token)).expect(204);
    await http().delete(`/api/v1/posts/${p2.id}`).set(auth(admin.token)).expect(204);

    await http().get(`/api/v1/posts/${p1.id}`).expect(404);
    const feed = await http().get('/api/v1/posts').expect(200);
    expect(feed.body.items).toHaveLength(0);
    await http().delete(`/api/v1/posts/${p1.id}`).set(auth(owner.token)).expect(404);
  });
});
