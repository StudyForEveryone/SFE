import { config as loadEnv } from 'dotenv';
import { PrismaClient } from '@prisma/client';

loadEnv({ quiet: true });

/** 사용법: pnpm --filter api admin:grant <handle> [--revoke] */
async function main() {
  const [handle, flag] = process.argv.slice(2);
  if (!handle) throw new Error('usage: admin:grant <handle> [--revoke]');
  const prisma = new PrismaClient();
  try {
    const role = flag === '--revoke' ? 'USER' : 'ADMIN';
    const user = await prisma.user.update({ where: { handle }, data: { role } });
    console.log(`${user.handle} → ${user.role} (다시 로그인하면 반영돼요)`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
