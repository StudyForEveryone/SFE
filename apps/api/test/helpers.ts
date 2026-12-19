import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

export async function createTestApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

export async function resetDb(app: INestApplication): Promise<void> {
  const prisma = app.get(PrismaService);
  await prisma.$executeRawUnsafe(
    'TRUNCATE "Like", "Bookmark", "Comment", "Post", "RefreshToken", "User" RESTART IDENTITY CASCADE',
  );
}

export async function login(
  app: INestApplication,
  handle: string,
  role: 'USER' | 'ADMIN' = 'USER',
): Promise<{ token: string; refreshToken: string; userId: string }> {
  const devLogin = () => request(app.getHttpServer()).post('/api/v1/auth/dev-login').send({ handle });
  let res = await devLogin();
  if (res.status !== 201) throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  if (role === 'ADMIN') {
    // 역할은 access 토큰에 담기므로 승격 후 다시 로그인해 새 토큰을 받는다.
    await app.get(PrismaService).user.update({ where: { id: res.body.user.id }, data: { role } });
    res = await devLogin();
  }
  return {
    token: res.body.tokens.accessToken,
    refreshToken: res.body.tokens.refreshToken,
    userId: res.body.user.id,
  };
}
