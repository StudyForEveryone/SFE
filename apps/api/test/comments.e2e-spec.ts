import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, login, resetDb } from './helpers';

describe('comments (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
  let owner: Awaited<ReturnType<typeof login>>;
  let postId: string;

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(async () => {
    await resetDb(app);
    owner = await login(app, 'owner');
    postId = (await http().post('/api/v1/posts').set(auth(owner.token)).send({ category: 'STUDY', body: 'p' })).body.id;
  });
  afterAll(() => app.close());

  it('creates comments, lists oldest first, and bumps commentCount', async () => {
    const c1 = await http().post(`/api/v1/posts/${postId}/comments`).set(auth(owner.token)).send({ body: '첫 댓글' }).expect(201);
    expect(c1.body).toMatchObject({ postId, body: '첫 댓글', author: { handle: 'owner' } });
    await http().post(`/api/v1/posts/${postId}/comments`).set(auth(owner.token)).send({ body: '둘째' }).expect(201);
    const list = await http().get(`/api/v1/posts/${postId}/comments`).expect(200);
    expect(list.body.items.map((c: { body: string }) => c.body)).toEqual(['첫 댓글', '둘째']);
    expect(list.body.nextCursor).toBeNull();
    const post = await http().get(`/api/v1/posts/${postId}`).expect(200);
    expect(post.body.commentCount).toBe(2);
  });

  it('requires login and rejects a 301-char comment', async () => {
    await http().post(`/api/v1/posts/${postId}/comments`).send({ body: 'x' }).expect(401);
    await http().post(`/api/v1/posts/${postId}/comments`).set(auth(owner.token)).send({ body: 'a'.repeat(301) }).expect(400);
  });

  it('only the author (or ADMIN) can delete a comment; count goes back down', async () => {
    const other = await login(app, 'other');
    const c = (await http().post(`/api/v1/posts/${postId}/comments`).set(auth(owner.token)).send({ body: 'x' })).body;
    await http().delete(`/api/v1/comments/${c.id}`).set(auth(other.token)).expect(403);
    await http().delete(`/api/v1/comments/${c.id}`).set(auth(owner.token)).expect(204);
    await http().delete(`/api/v1/comments/${c.id}`).set(auth(owner.token)).expect(404);
    const post = await http().get(`/api/v1/posts/${postId}`).expect(200);
    expect(post.body.commentCount).toBe(0);
    const list = await http().get(`/api/v1/posts/${postId}/comments`).expect(200);
    expect(list.body.items).toHaveLength(0);
  });

  it('returns 404 when commenting on or listing a deleted post', async () => {
    await http().delete(`/api/v1/posts/${postId}`).set(auth(owner.token)).expect(204);
    await http().post(`/api/v1/posts/${postId}/comments`).set(auth(owner.token)).send({ body: 'x' }).expect(404);
    await http().get(`/api/v1/posts/${postId}/comments`).expect(404);
  });
});
