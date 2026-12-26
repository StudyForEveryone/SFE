import { Inject, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { ADMIN_USERS_PAGE, type AdminStatsDto, type AdminUserDto, type AdminUsersQuery, type Page } from '@sfe/shared';
import type { Clock } from '../battles/clock';
import { PrismaService } from '../prisma/prisma.service';
import { isCrowned } from '../users/user.mapper';

export const ADMIN_CLOCK = Symbol('ADMIN_CLOCK');

const DAY_MS = 24 * 60 * 60 * 1000;
const KST_MS = 9 * 60 * 60 * 1000;

/** 그 시각이 속한 날의 0시(한국 시간). */
const kstDayStart = (at: Date) => new Date(Math.floor((at.getTime() + KST_MS) / DAY_MS) * DAY_MS - KST_MS);
/** 'YYYY-MM-DD' (한국 시간) */
const kstDate = (at: Date) => new Date(at.getTime() + KST_MS).toISOString().slice(0, 10);

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(ADMIN_CLOCK) private readonly clock: Clock,
  ) {}

  async stats(): Promise<AdminStatsDto> {
    const now = this.clock.now();
    const today = kstDayStart(now);
    const weekAgo = new Date(now.getTime() - 7 * DAY_MS);
    const twoWeeksAgo = new Date(now.getTime() - 14 * DAY_MS);
    const chartStart = new Date(today.getTime() - 6 * DAY_MS);
    const live = { deletedAt: null };

    const [totalUsers, newUsersToday, postsLast7Days, postsPrev7Days, likesToday, commentsToday, joined] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({ where: { createdAt: { gte: today } } }),
        this.prisma.post.count({ where: { ...live, createdAt: { gte: weekAgo, lte: now } } }),
        this.prisma.post.count({ where: { ...live, createdAt: { gte: twoWeeksAgo, lt: weekAgo } } }),
        this.prisma.like.count({ where: { createdAt: { gte: today } } }),
        this.prisma.comment.count({ where: { ...live, createdAt: { gte: today } } }),
        this.prisma.user.findMany({ where: { createdAt: { gte: chartStart } }, select: { createdAt: true } }),
      ]);

    const signupsLast7Days = Array.from({ length: 7 }, (_, i) => ({
      date: kstDate(new Date(chartStart.getTime() + i * DAY_MS)),
      count: 0,
    }));
    const byDate = new Map(signupsLast7Days.map((d) => [d.date, d]));
    for (const u of joined) {
      const slot = byDate.get(kstDate(u.createdAt));
      if (slot) slot.count += 1;
    }
    return { totalUsers, newUsersToday, postsLast7Days, postsPrev7Days, likesToday, commentsToday, signupsLast7Days };
  }

  async users(query: AdminUsersQuery): Promise<Page<AdminUserDto>> {
    const offset = query.cursor ? Number(query.cursor) : 0;
    const where: Prisma.UserWhereInput = query.q
      ? {
          OR: [
            { handle: { contains: query.q, mode: 'insensitive' } },
            { displayName: { contains: query.q, mode: 'insensitive' } },
          ],
        }
      : {};
    const orderBy: Prisma.UserOrderByWithRelationInput[] =
      query.sort === 'posts'
        ? [{ posts: { _count: 'desc' } }, { createdAt: 'desc' }, { id: 'desc' }]
        : [{ createdAt: 'desc' }, { id: 'desc' }];
    const rows = await this.prisma.user.findMany({
      where,
      orderBy,
      skip: offset,
      take: ADMIN_USERS_PAGE + 1,
      select: {
        handle: true,
        displayName: true,
        role: true,
        provider: true,
        crownUntil: true,
        createdAt: true,
        _count: { select: { posts: { where: { deletedAt: null } } } },
      },
    });
    const now = this.clock.now();
    const items = rows.slice(0, ADMIN_USERS_PAGE).map((u) => ({
      handle: u.handle,
      displayName: u.displayName,
      role: u.role,
      provider: u.provider,
      crowned: isCrowned(u.crownUntil, now),
      postCount: u._count.posts,
      createdAt: u.createdAt.toISOString(),
    }));
    return { items, nextCursor: rows.length > ADMIN_USERS_PAGE ? String(offset + ADMIN_USERS_PAGE) : null };
  }
}
