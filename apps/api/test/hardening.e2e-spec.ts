import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, login, resetDb } from './helpers';

describe('public server hardening (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const saved = { ...process.env };

  beforeAll(async () => {
    process.env.THROTTLE_WRITE_LIMIT = '3';
    delete process.env.THROTTLE_LIMIT; // 기본 읽기 한도로 테스트
    app = await createTestApp();
  });
  beforeEach(() => resetDb(app));
  afterAll(async () => {
    process.env.THROTTLE_LIMIT = saved.THROTTLE_LIMIT;
    process.env.THROTTLE_WRITE_LIMIT = saved.THROTTLE_WRITE_LIMIT;
    await app.close();
  });

  it('GET /health returns ok without auth', async () => {
    const res = await http().get('/api/v1/health').expect(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('sets security headers', async () => {
    const res = await http().get('/api/v1/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('rate-limits writes per client IP (X-Forwarded-For from the proxy)', async () => {
    const { token } = await login(app, 'spammer');
    const post = (ip: string) =>
      http()
        .post('/api/v1/posts')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Forwarded-For', ip)
        .send({ category: 'STUDY', body: 'x' });
    for (let i = 0; i < 3; i++) await post('203.0.113.1').expect(201);
    const blocked = await post('203.0.113.1').expect(429);
    expect(blocked.body.error.code).toBe('TOO_MANY_REQUESTS');
    await post('203.0.113.2').expect(201);
  });

  it('does not apply the write limit to reads', async () => {
    for (let i = 0; i < 5; i++) await http().get('/api/v1/posts').set('X-Forwarded-For', '203.0.113.9').expect(200);
  });

  it('rejects oversized JSON bodies with 413', async () => {
    const res = await http()
      .post('/api/v1/auth/dev-login')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ handle: 'a'.repeat(120 * 1024) }))
      .expect(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('rejects malformed JSON with 400, not 500', async () => {
    const res = await http()
      .post('/api/v1/auth/dev-login')
      .set('content-type', 'application/json')
      .send('{"handle":')
      .expect(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it('default read limit tolerates SSR traffic from one server IP (150 reads/min)', async () => {
    for (let i = 0; i < 150; i++) {
      await http().get('/api/v1/health').set('X-Forwarded-For', '198.51.100.7');
      await http().get('/api/v1/users/nobody_xyz').set('X-Forwarded-For', '198.51.100.7').expect(404);
    }
  });
});
