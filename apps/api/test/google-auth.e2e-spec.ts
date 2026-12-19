import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { GOOGLE_ID_TOKEN_VERIFIER, type GoogleIdTokenVerifier } from '../src/auth/providers/google.provider';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, resetDb } from './helpers';

/** 가짜 토큰 형식: "ok|<sub>|<email>|<name>|<verified:1/0>" — 그 외는 검증 실패. */
const fakeVerifier: GoogleIdTokenVerifier = {
  async verify(idToken: string) {
    const [tag, sub, email, name, verified] = idToken.split('|');
    if (tag !== 'ok') throw new Error('invalid token');
    return { sub, email: email || undefined, name: name || undefined, emailVerified: verified === '1' };
  },
};

describe('google login (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const google = (idToken: string) => http().post('/api/v1/auth/google').send({ idToken });

  beforeAll(async () => {
    process.env.GOOGLE_CLIENT_ID = 'test-client-id';
    app = await createTestApp([{ token: GOOGLE_ID_TOKEN_VERIFIER, value: fakeVerifier }]);
  });
  beforeEach(() => resetDb(app));
  afterAll(async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    await app.close();
  });

  it('signs up a new user from the email local part and name, without storing the email', async () => {
    const res = await google('ok|sub-1|minji.kim@gmail.com|김민지|1').expect(201);
    expect(res.body.tokens.accessToken).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ handle: 'minji_kim', displayName: '김민지', role: 'USER' });
    const user = await app.get(PrismaService).user.findUniqueOrThrow({ where: { id: res.body.user.id } });
    expect(user).toMatchObject({ provider: 'GOOGLE', providerId: 'sub-1' });
    expect(JSON.stringify(user)).not.toContain('gmail.com');
  });

  it('logs the same Google account into the same user', async () => {
    const a = await google('ok|sub-1|minji.kim@gmail.com|김민지|1').expect(201);
    const b = await google('ok|sub-1|minji.kim@gmail.com|김민지|1').expect(201);
    expect(b.body.user.id).toBe(a.body.user.id);
  });

  it('adds a number when the handle is taken', async () => {
    await google('ok|sub-1|minji.kim@gmail.com|A|1').expect(201);
    const res = await google('ok|sub-2|minji.kim@naver.com|B|1').expect(201);
    expect(res.body.user.handle).toBe('minji_kim2');
  });

  it('creates exactly one user for concurrent first logins', async () => {
    const results = await Promise.all(Array.from({ length: 5 }, () => google('ok|sub-9|race@x.com|R|1')));
    expect(results.map((r) => r.status)).toEqual([201, 201, 201, 201, 201]);
    expect(new Set(results.map((r) => r.body.user.id)).size).toBe(1);
    expect(await app.get(PrismaService).user.count()).toBe(1);
  });

  it('rejects unverified emails and invalid tokens with 401', async () => {
    await google('ok|sub-3|x@x.com|X|0').expect(401);
    const res = await google('garbage').expect(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('validates the body', async () => {
    await http().post('/api/v1/auth/google').send({}).expect(400);
  });

  it('is disabled (404) when GOOGLE_CLIENT_ID is not configured', async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    try {
      await google('ok|sub-1|a@b.com|A|1').expect(404);
    } finally {
      process.env.GOOGLE_CLIENT_ID = 'test-client-id';
    }
  });
});
