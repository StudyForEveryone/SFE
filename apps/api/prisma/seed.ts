import { config as loadEnv } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { LEGACY_SEED_HANDLES, SEED_POSTS, SEED_USERS } from './seed-data';

loadEnv({ quiet: true });
const prisma = new PrismaClient();
const HOUR = 60 * 60 * 1000;

async function main() {
  const handles = [...SEED_USERS.map((u) => u.handle), ...LEGACY_SEED_HANDLES];

  // 재실행 가능: 기존 시드 계정의 데이터를 지우고 다시 만든다.
  const existing = await prisma.user.findMany({ where: { handle: { in: handles } }, select: { id: true } });
  const ids = existing.map((u) => u.id);
  if (ids.length) {
    const seedPosts = { post: { authorId: { in: ids } } };
    await prisma.$transaction([
      prisma.like.deleteMany({ where: { OR: [{ userId: { in: ids } }, seedPosts] } }),
      prisma.bookmark.deleteMany({ where: { OR: [{ userId: { in: ids } }, seedPosts] } }),
      prisma.comment.deleteMany({ where: { OR: [{ authorId: { in: ids } }, seedPosts] } }),
      prisma.post.deleteMany({ where: { authorId: { in: ids } } }),
      prisma.refreshToken.deleteMany({ where: { userId: { in: ids } } }),
      prisma.user.deleteMany({ where: { id: { in: ids } } }),
    ]);
  }

  const userId = new Map<string, string>();
  for (const u of SEED_USERS) {
    const created = await prisma.user.create({
      data: { ...u, provider: 'DEV', providerId: u.handle.toLowerCase() },
    });
    userId.set(u.handle, created.id);
  }

  // 최근 7일에 고르게 분산 (배열 앞쪽일수록 최신).
  const now = Date.now();
  const step = (7 * 24 * HOUR) / SEED_POSTS.length;
  for (const [i, p] of SEED_POSTS.entries()) {
    const createdAt = new Date(now - i * step - 5 * 60 * 1000);
    const likedBy = p.likedBy ?? [];
    const comments = p.comments ?? [];
    await prisma.post.create({
      data: {
        authorId: userId.get(p.author)!,
        body: p.body,
        youtubeUrl: p.youtubeUrl ?? null,
        createdAt,
        likeCount: likedBy.length,
        commentCount: comments.length,
        likes: { create: likedBy.map((h) => ({ userId: userId.get(h)! })) },
        comments: {
          create: comments.map((c, j) => ({
            authorId: userId.get(c.author)!,
            body: c.body,
            createdAt: new Date(createdAt.getTime() + (j + 1) * 20 * 60 * 1000),
          })),
        },
      },
    });
  }
  console.log(`seeded ${SEED_USERS.length} users, ${SEED_POSTS.length} posts`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
