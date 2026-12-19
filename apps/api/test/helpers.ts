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
  const res = await request(app.getHttpServer()).post('/api/v1/auth/dev-login').send({ handle });
  if (res.status !== 201) throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  if (role === 'ADMIN') {
    await app.get(PrismaService).user.update({ where: { id: res.body.user.id }, data: { role } });
  }
  return {
    token: res.body.tokens.accessToken,
    refreshToken: res.body.tokens.refreshToken,
    userId: res.body.user.id,
  };
}
