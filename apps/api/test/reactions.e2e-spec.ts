import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, login, resetDb } from './helpers';

describe('likes, bookmarks, profile posts (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
  let user: Awaited<ReturnType<typeof login>>;

  const newPost = async (token: string, body = 'p') =>
    (await http().post('/api/v1/posts').set(auth(token)).send({ category: 'STUDY', body })).body.id as string;

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(async () => {
    await resetDb(app);
    user = await login(app, 'reader');
  });
  afterAll(() => app.close());

  it('like is idempotent: PUT twice → 1, DELETE twice → 0', async () => {
    const id = await newPost(user.token);
    await http().put(`/api/v1/posts/${id}/like`).set(auth(user.token)).expect(204);
    await http().put(`/api/v1/posts/${id}/like`).set(auth(user.token)).expect(204);
    let post = await http().get(`/api/v1/posts/${id}`).set(auth(user.token)).expect(200);
    expect(post.body).toMatchObject({ likeCount: 1, likedByMe: true });

    const anon = await http().get(`/api/v1/posts/${id}`).expect(200);
    expect(anon.body.likedByMe).toBe(false);

    await http().delete(`/api/v1/posts/${id}/like`).set(auth(user.token)).expect(204);
    await http().delete(`/api/v1/posts/${id}/like`).set(auth(user.token)).expect(204);
    post = await http().get(`/api/v1/posts/${id}`).set(auth(user.token)).expect(200);
    expect(post.body).toMatchObject({ likeCount: 0, likedByMe: false });
  });

  it('concurrent likes by the same user count once', async () => {
    const id = await newPost(user.token);
    await Promise.all(
      Array.from({ length: 5 }, () => http().put(`/api/v1/posts/${id}/like`).set(auth(user.token))),
    );
    const post = await http().get(`/api/v1/posts/${id}`).expect(200);
    expect(post.body.likeCount).toBe(1);
  });

  it('likes require login', async () => {
    const id = await newPost(user.token);
    await http().put(`/api/v1/posts/${id}/like`).expect(401);
  });

  it('bookmarks show up in /me/bookmarks newest-saved first and disappear on removal', async () => {
    const a = await newPost(user.token, 'a');
    const b = await newPost(user.token, 'b');
    await http().put(`/api/v1/posts/${b}/bookmark`).set(auth(user.token)).expect(204);
    await http().put(`/api/v1/posts/${a}/bookmark`).set(auth(user.token)).expect(204);
    await http().put(`/api/v1/posts/${a}/bookmark`).set(auth(user.token)).expect(204);
    let list = await http().get('/api/v1/me/bookmarks').set(auth(user.token)).expect(200);
    expect(list.body.items.map((p: { body: string }) => p.body)).toEqual(['a', 'b']);
    expect(list.body.items[0].bookmarkedByMe).toBe(true);

    await http().delete(`/api/v1/posts/${a}/bookmark`).set(auth(user.token)).expect(204);
    list = await http().get('/api/v1/me/bookmarks').set(auth(user.token)).expect(200);
    expect(list.body.items.map((p: { body: string }) => p.body)).toEqual(['b']);
    await http().get('/api/v1/me/bookmarks').expect(401);
  });

  it('bookmarks of a deleted post are hidden', async () => {
    const id = await newPost(user.token);
    await http().put(`/api/v1/posts/${id}/bookmark`).set(auth(user.token)).expect(204);
    await http().delete(`/api/v1/posts/${id}`).set(auth(user.token)).expect(204);
    const list = await http().get('/api/v1/me/bookmarks').set(auth(user.token)).expect(200);
    expect(list.body.items).toHaveLength(0);
  });

  it('like/bookmark on a deleted or missing post → 404', async () => {
    const id = await newPost(user.token);
    await http().delete(`/api/v1/posts/${id}`).set(auth(user.token)).expect(204);
    await http().put(`/api/v1/posts/${id}/like`).set(auth(user.token)).expect(404);
    await http().put(`/api/v1/posts/${id}/bookmark`).set(auth(user.token)).expect(404);
    await http().put('/api/v1/posts/nope/like').set(auth(user.token)).expect(404);
  });

  it('GET /users/:handle/posts lists only that user\'s posts; profile counts them', async () => {
    const other = await login(app, 'other');
    await newPost(user.token, 'mine');
    await newPost(other.token, 'theirs');
    const res = await http().get('/api/v1/users/reader/posts').expect(200);
    expect(res.body.items.map((p: { body: string }) => p.body)).toEqual(['mine']);
    const profile = await http().get('/api/v1/users/reader').expect(200);
    expect(profile.body.postCount).toBe(1);
    await http().get('/api/v1/users/ghost/posts').expect(404);
  });
});
