import { Inject, Injectable, Logger } from '@nestjs/common';
import type { BattleTopic, Prisma } from '@prisma/client';
import {
  BATTLE_ENTRIES_PER_USER,
  type BattleTopicDto,
  type BattleWinnerDto,
  type CreateBattleEntryInput,
  type CreateBattleTopicInput,
  type CurrentBattleDto,
  type PostDto,
} from '@sfe/shared';
import { badRequest, conflict, notFound } from '../common/errors';
import { postInclude, toPostDto, type PostRow } from '../posts/post.mapper';
import { PrismaService } from '../prisma/prisma.service';
import { BATTLE_CLOCK, type Clock } from './clock';
import { isoWeek, kstMidnight, WEEK_MS } from './week';

const RANK_LIMIT = 50;
const WINNERS_LIMIT = 20;
const CROWN_MS = WEEK_MS;

/** 1등 = 좋아요 최다, 동점이면 먼저 올린 글. */
const rankOrder: Prisma.PostOrderByWithRelationInput[] = [{ likeCount: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }];

/** 마감 작업을 한 번에 한 요청만 하도록 잡는 잠금 이름. */
export const closeLockKey = (topicId: string) => `battle-close:${topicId}`;

type TopicWithCount = BattleTopic & { _count: { entries: number } };
const withCount = { _count: { select: { entries: { where: { deletedAt: null } } } } } as const;

function toTopicDto(t: TopicWithCount): BattleTopicDto {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    startsAt: t.startsAt.toISOString(),
    endsAt: t.endsAt.toISOString(),
    ...isoWeek(t.startsAt),
    entryCount: t._count.entries,
    closed: t.closedAt !== null,
  };
}

@Injectable()
export class BattlesService {
  private readonly log = new Logger(BattlesService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(BATTLE_CLOCK) private readonly clock: Clock,
  ) {}

  // ── 운영진 ────────────────────────────────────────────────────────────

  async createTopic(input: CreateBattleTopicInput): Promise<BattleTopicDto> {
    const startsAt = kstMidnight(input.startsOn);
    const exists = await this.prisma.battleTopic.findUnique({ where: { startsAt } });
    if (exists) throw conflict('BATTLE_WEEK_TAKEN', '그 주에는 이미 주제가 있어요');
    const t = await this.prisma.battleTopic.create({
      data: {
        title: input.title,
        description: input.description || null,
        startsAt,
        endsAt: new Date(startsAt.getTime() + WEEK_MS),
      },
      include: withCount,
    });
    return toTopicDto(t);
  }

  /** 진행 중 + 예정 주제. */
  async openTopics(): Promise<BattleTopicDto[]> {
    const rows = await this.prisma.battleTopic.findMany({
      where: { closedAt: null },
      orderBy: { startsAt: 'asc' },
      include: withCount,
    });
    return rows.map(toTopicDto);
  }

  /** 시작 전 주제만 지울 수 있다. */
  async deleteTopic(id: string): Promise<void> {
    const t = await this.prisma.battleTopic.findUnique({ where: { id } });
    if (!t) throw notFound('주제를 찾을 수 없어요');
    if (t.startsAt <= this.clock.now()) throw conflict('BATTLE_STARTED', '이미 시작한 배틀은 지울 수 없어요');
    await this.prisma.battleTopic.delete({ where: { id } });
  }

  // ── 참가 ──────────────────────────────────────────────────────────────

  private findCurrent(now: Date) {
    return this.prisma.battleTopic.findFirst({
      where: { startsAt: { lte: now }, endsAt: { gt: now } },
      include: withCount,
    });
  }

  async current(viewerId?: string): Promise<CurrentBattleDto> {
    const now = this.clock.now();
    // 스케줄러가 실패해도 결과가 나오도록, 조회할 때 지난 주제를 마감한다.
    // 마감이 실패하거나 다른 요청이 마감 중이어도 화면은 떠야 한다.
    await this.closeDue().catch((err: unknown) => this.log.warn(`lazy close failed: ${String(err)}`));
    const [topic, lastWinner] = await Promise.all([this.findCurrent(now), this.lastWinner(viewerId)]);
    if (!topic) return { topic: null, entries: [], myEntryCount: 0, lastWinner };
    const [rows, myEntryCount] = await Promise.all([
      this.prisma.post.findMany({
        where: { battleTopicId: topic.id, deletedAt: null },
        orderBy: rankOrder,
        take: RANK_LIMIT,
        include: postInclude(viewerId),
      }),
      viewerId
        ? this.prisma.post.count({ where: { battleTopicId: topic.id, authorId: viewerId, deletedAt: null } })
        : Promise.resolve(0),
    ]);
    return { topic: toTopicDto(topic), entries: (rows as PostRow[]).map(toPostDto), myEntryCount, lastWinner };
  }

  async enter(authorId: string, input: CreateBattleEntryInput): Promise<PostDto> {
    const now = this.clock.now();
    const topic = await this.findCurrent(now);
    if (!topic || topic.closedAt) throw notFound('진행 중인 배틀이 없어요');
    const post = await this.prisma.$transaction(async (tx) => {
      // 같은 사람이 동시에 여러 번 보내도 3개를 넘지 않게, 사람·주제별로 줄을 세운다.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`battle:${topic.id}:${authorId}`}, 0))`;
      const mine = await tx.post.count({ where: { battleTopicId: topic.id, authorId, deletedAt: null } });
      if (mine >= BATTLE_ENTRIES_PER_USER) {
        throw badRequest('BATTLE_ENTRY_LIMIT', `한 배틀에 드립은 ${BATTLE_ENTRIES_PER_USER}개까지 올릴 수 있어요`);
      }
      return tx.post.create({
        data: { authorId, body: input.body, battleTopicId: topic.id },
        include: postInclude(authorId),
      });
    });
    return toPostDto(post as PostRow);
  }

  // ── 결과 ──────────────────────────────────────────────────────────────

  private async lastWinner(viewerId?: string): Promise<BattleWinnerDto | null> {
    const [w] = await this.winners(viewerId, 1);
    return w ?? null;
  }

  /** 명예의 전당: 우승작이 있는 지난 배틀, 최근 순. */
  async winners(viewerId?: string, take = WINNERS_LIMIT): Promise<BattleWinnerDto[]> {
    const rows = await this.prisma.battleTopic.findMany({
      where: { closedAt: { not: null }, winnerPost: { deletedAt: null } },
      orderBy: { startsAt: 'desc' },
      take,
      include: { ...withCount, winnerPost: { include: postInclude(viewerId) } },
    });
    return rows.map((t) => ({ topic: toTopicDto(t), post: t.winnerPost ? toPostDto(t.winnerPost as PostRow) : null }));
  }

  /**
   * 끝난 주제를 마감한다: 우승 글 결정 → 왕관 → 참가자 알림.
   * 같은 트랜잭션에서 "마감 표시"를 먼저 선점하므로, 동시에 여러 번 불려도 한 번만 처리된다.
   */
  async closeDue(): Promise<{ closed: number }> {
    const now = this.clock.now();
    const due = await this.prisma.battleTopic.findMany({
      where: { closedAt: null, endsAt: { lte: now } },
      orderBy: { endsAt: 'asc' },
      select: { id: true },
    });
    let closed = 0;
    for (const { id } of due) {
      const done = await this.prisma.$transaction(async (tx) => {
        // 이미 누가 마감 중이면 기다리지 않고 넘어간다 (그쪽이 끝낸다).
        const [{ locked }] = await tx.$queryRaw<{ locked: boolean }[]>`
          SELECT pg_try_advisory_xact_lock(hashtextextended(${closeLockKey(id)}, 0)) AS locked`;
        if (!locked) return false;
        const { count } = await tx.battleTopic.updateMany({ where: { id, closedAt: null }, data: { closedAt: now } });
        if (!count) return false;
        const topic = await tx.battleTopic.findUniqueOrThrow({ where: { id } });
        // 마감 시각 전에 눌린 좋아요만 센다. 동점이면 먼저 올린 글.
        const [winner] = await tx.$queryRaw<{ id: string; authorId: string }[]>`
          SELECT p.id, p."authorId"
          FROM "Post" p
          LEFT JOIN "Like" l ON l."postId" = p.id AND l."createdAt" < ${topic.endsAt}
          WHERE p."battleTopicId" = ${id} AND p."deletedAt" IS NULL
          GROUP BY p.id
          ORDER BY COUNT(l."postId") DESC, p."createdAt" ASC, p.id ASC
          LIMIT 1`;
        if (!winner) return true;
        await tx.battleTopic.update({ where: { id }, data: { winnerPostId: winner.id } });
        await tx.user.update({
          where: { id: winner.authorId },
          data: { crownUntil: new Date(topic.endsAt.getTime() + CROWN_MS) },
        });
        const participants = await tx.post.findMany({
          where: { battleTopicId: id, deletedAt: null },
          distinct: ['authorId'],
          select: { authorId: true },
        });
        await tx.notification.createMany({
          data: participants.map((p) => ({
            type: 'BATTLE_RESULT' as const,
            recipientId: p.authorId,
            actorId: winner.authorId,
            postId: winner.id,
          })),
        });
        return true;
      });
      if (done) {
        closed += 1;
        this.log.log(`battle ${id} closed`);
      }
    }
    return { closed };
  }
}
