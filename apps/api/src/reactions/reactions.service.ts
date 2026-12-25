import { Injectable } from '@nestjs/common';
import type { Page, PostDto } from '@sfe/shared';
import { afterCursor, toPage } from '../posts/cursor';
import { postInclude, toPostDto, type PostRow } from '../posts/post.mapper';
import { NotificationsService } from '../notifications/notifications.service';
import { PostsService } from '../posts/posts.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly posts: PostsService,
    private readonly notifications: NotificationsService,
  ) {}

  /** 멱등: 이미 눌렀으면 아무것도 하지 않는다. 동시 요청에도 카운트는 한 번만 오른다. */
  async like(userId: string, postId: string): Promise<void> {
    await this.posts.assertExists(postId);
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.like.createMany({ data: [{ userId, postId }], skipDuplicates: true });
      if (!count) return;
      await tx.post.update({ where: { id: postId }, data: { likeCount: { increment: 1 } } });
      await this.notifications.onLike(tx, userId, postId);
    });
  }

  async unlike(userId: string, postId: string): Promise<void> {
    await this.posts.assertExists(postId);
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.like.deleteMany({ where: { userId, postId } });
      if (!count) return;
      await tx.post.update({ where: { id: postId }, data: { likeCount: { decrement: 1 } } });
      await this.notifications.onUnlike(tx, userId, postId);
    });
  }

  async bookmark(userId: string, postId: string): Promise<void> {
    await this.posts.assertExists(postId);
    await this.prisma.bookmark.createMany({ data: [{ userId, postId }], skipDuplicates: true });
  }

  async unbookmark(userId: string, postId: string): Promise<void> {
    await this.posts.assertExists(postId);
    await this.prisma.bookmark.deleteMany({ where: { userId, postId } });
  }

  /** 저장한 순(최신 먼저). 커서 키는 (bookmark.createdAt, postId). */
  async listBookmarks(userId: string, query: { cursor?: string; limit: number }): Promise<Page<PostDto>> {
    const rows = await this.prisma.bookmark.findMany({
      where: { AND: [{ userId, post: { deletedAt: null } }, afterCursor(query.cursor, 'desc', 'postId')] },
      orderBy: [{ createdAt: 'desc' }, { postId: 'desc' }],
      take: query.limit + 1,
      include: { post: { include: postInclude(userId) } },
    });
    return toPage(
      rows.map((b) => ({ createdAt: b.createdAt, id: b.postId, post: b.post as PostRow })),
      query.limit,
      (r) => toPostDto(r.post),
    );
  }
}
