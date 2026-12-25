import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthorDto, NotificationDto, NotificationsDto, UnreadCountDto } from '@sfe/shared';
import { PrismaService } from '../prisma/prisma.service';
import { authorSelect, toAuthor } from '../users/user.mapper';

type Tx = Prisma.TransactionClient;

const DAY_MS = 24 * 60 * 60 * 1000;
const RETAIN_MS = 30 * DAY_MS;
const LIST_LIMIT = 50;
/** 묶기 전에 읽어오는 최대 행 수 (30일치면 충분). */
const SCAN_LIMIT = 500;
const EXCERPT_MAX = 60;

/** 글이 삭제됐거나 댓글이 삭제된 알림은 보여주지도 세지도 않는다. */
const visible = (recipientId: string, now: Date): Prisma.NotificationWhereInput => ({
  recipientId,
  createdAt: { gte: new Date(now.getTime() - RETAIN_MS) },
  post: { deletedAt: null },
  OR: [{ commentId: null }, { comment: { deletedAt: null } }],
});

/** 첫 줄만, 너무 길면 자른다. */
export function excerpt(text: string): string {
  const line = text.trim().split('\n')[0].trim();
  return line.length > EXCERPT_MAX ? `${line.slice(0, EXCERPT_MAX)}…` : line;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** 새 좋아요가 생긴 같은 트랜잭션에서 부른다. 자기 글이면 기록하지 않는다. */
  async onLike(tx: Tx, actorId: string, postId: string): Promise<void> {
    const post = await tx.post.findUnique({ where: { id: postId }, select: { authorId: true } });
    if (!post || post.authorId === actorId) return;
    await tx.notification.create({ data: { type: 'LIKE', recipientId: post.authorId, actorId, postId } });
  }

  /** 좋아요를 취소하면 그 알림도 지운다 (눌렀다 취소했다 하며 도배할 수 없게). */
  async onUnlike(tx: Tx, actorId: string, postId: string): Promise<void> {
    await tx.notification.deleteMany({ where: { type: 'LIKE', actorId, postId } });
  }

  async onComment(tx: Tx, actorId: string, postId: string, commentId: string): Promise<void> {
    const post = await tx.post.findUnique({ where: { id: postId }, select: { authorId: true } });
    if (!post || post.authorId === actorId) return;
    await tx.notification.create({ data: { type: 'COMMENT', recipientId: post.authorId, actorId, postId, commentId } });
  }

  async list(userId: string, now = new Date()): Promise<NotificationsDto> {
    await this.prisma.notification.deleteMany({
      where: { recipientId: userId, createdAt: { lt: new Date(now.getTime() - RETAIN_MS) } },
    });
    const rows = await this.prisma.notification.findMany({
      where: visible(userId, now),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: SCAN_LIMIT,
      include: {
        actor: { select: authorSelect },
        post: { select: { id: true, body: true, battleTopic: { select: { title: true } } } },
        comment: { select: { body: true } },
      },
    });

    const items: NotificationDto[] = [];
    const likeGroups = new Map<string, { actors: AuthorDto[]; actorCount: number; unread: boolean }>();
    for (const r of rows) {
      const post = { id: r.post.id, excerpt: excerpt(r.post.body) };
      if (r.type === 'LIKE') {
        const group = likeGroups.get(r.postId);
        if (group) {
          group.actorCount += 1;
          if (group.actors.length < 2) group.actors.push(toAuthor(r.actor));
          if (!r.readAt) group.unread = true;
          continue;
        }
        const g = { actors: [toAuthor(r.actor)], actorCount: 1, unread: !r.readAt };
        likeGroups.set(r.postId, g);
        // 묶음 객체를 그대로 넣어 두고, 같은 글의 이전 좋아요가 나오면 위에서 갱신된다.
        items.push(Object.assign(g, { type: 'LIKE' as const, id: `like:${r.postId}`, post, createdAt: r.createdAt.toISOString() }));
      } else if (r.type === 'BATTLE_RESULT') {
        items.push({
          type: 'BATTLE_RESULT',
          id: r.id,
          post,
          topicTitle: r.post.battleTopic?.title ?? '',
          winner: toAuthor(r.actor),
          won: r.actorId === userId,
          createdAt: r.createdAt.toISOString(),
          unread: !r.readAt,
        });
      } else {
        items.push({
          type: 'COMMENT',
          id: r.id,
          post,
          actor: toAuthor(r.actor),
          commentExcerpt: excerpt(r.comment?.body ?? ''),
          createdAt: r.createdAt.toISOString(),
          unread: !r.readAt,
        });
      }
    }
    return { items: items.slice(0, LIST_LIMIT) };
  }

  async unreadCount(userId: string, now = new Date()): Promise<UnreadCountDto> {
    const count = await this.prisma.notification.count({ where: { ...visible(userId, now), readAt: null } });
    return { count };
  }

  /** 사용자가 본 시점(before)까지만 읽음. 그 사이에 온 알림은 안 읽음으로 남긴다. */
  async markReadUpTo(userId: string, before: Date, now = new Date()): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { recipientId: userId, readAt: null, createdAt: { lte: before } },
      data: { readAt: now },
    });
  }
}
