import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, login, resetDb } from './helpers';

describe('auth & me (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(() => resetDb(app));
  afterAll(() => app.close());

  it('dev-login creates a user and returns a token pair', async () => {
    const res = await http().post('/api/v1/auth/dev-login').send({ handle: 'goh3_kim' }).expect(201);
    expect(res.body.tokens.accessToken).toEqual(expect.any(String));
    expect(res.body.tokens.refreshToken).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ handle: 'goh3_kim', displayName: 'goh3_kim', role: 'USER' });
  });

  it('dev-login with the same handle returns the same user', async () => {
    const a = await login(app, 'same_user');
    const b = await login(app, 'same_user');
    expect(b.userId).toBe(a.userId);
  });

  it('rejects an invalid handle with VALIDATION_ERROR', async () => {
    const res = await http().post('/api/v1/auth/dev-login').send({ handle: 'a-b' }).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('GET /me requires a token', async () => {
    const res = await http().get('/api/v1/me').expect(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('GET /me returns the current user, PATCH /me updates it', async () => {
    const { token } = await login(app, 'me_user');
    await http().get('/api/v1/me').set('Authorization', `Bearer ${token}`).expect(200);
    const res = await http()
      .patch('/api/v1/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ displayName: '고3 생존기', bio: '6모 3등급→1등급' })
      .expect(200);
    expect(res.body).toMatchObject({ handle: 'me_user', displayName: '고3 생존기', bio: '6모 3등급→1등급' });
  });

  it('refresh rotates tokens and the old refresh token stops working', async () => {
    const { refreshToken } = await login(app, 'rot_user');
    const res = await http().post('/api/v1/auth/refresh').send({ refreshToken }).expect(201);
    expect(res.body.refreshToken).not.toBe(refreshToken);
    await http().get('/api/v1/me').set('Authorization', `Bearer ${res.body.accessToken}`).expect(200);
    await http().post('/api/v1/auth/refresh').send({ refreshToken }).expect(401);
  });

  it('logout revokes the refresh token', async () => {
    const { token, refreshToken } = await login(app, 'bye_user');
    await http()
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .send({ refreshToken })
      .expect(204);
    await http().post('/api/v1/auth/refresh').send({ refreshToken }).expect(401);
  });

  it('rejects a garbage access token', async () => {
    await http().get('/api/v1/me').set('Authorization', 'Bearer nope').expect(401);
  });

  it('GET /users/:handle returns a profile, 404 for unknown', async () => {
    await login(app, 'profile_u');
    const res = await http().get('/api/v1/users/profile_u').expect(200);
    expect(res.body).toMatchObject({ handle: 'profile_u', postCount: 0, role: 'USER' });
    const nf = await http().get('/api/v1/users/nobody_here').expect(404);
    expect(nf.body.error.code).toBe('NOT_FOUND');
  });

  it('dev-login is disabled unless ENABLE_DEV_LOGIN=true', async () => {
    const prev = process.env.ENABLE_DEV_LOGIN;
    try {
      delete process.env.ENABLE_DEV_LOGIN;
      await http().post('/api/v1/auth/dev-login').send({ handle: 'blocked' }).expect(404);
      process.env.ENABLE_DEV_LOGIN = 'false';
      await http().post('/api/v1/auth/dev-login').send({ handle: 'blocked' }).expect(404);
    } finally {
      process.env.ENABLE_DEV_LOGIN = prev;
    }
  });

  it('logout works with only the refresh token (expired access token case)', async () => {
    const { refreshToken } = await login(app, 'expired_user');
    await http().post('/api/v1/auth/logout').send({ refreshToken }).expect(204);
    await http().post('/api/v1/auth/refresh').send({ refreshToken }).expect(401);
  });
});
