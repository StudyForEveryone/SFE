import { Injectable } from '@nestjs/common';
import type { CommentDto, CreateCommentInput, Page } from '@sfe/shared';
import type { AuthUser } from '../common/current-user.decorator';
import { forbidden, notFound } from '../common/errors';
import { afterCursor, toPage } from '../posts/cursor';
import { NotificationsService } from '../notifications/notifications.service';
import { PostsService } from '../posts/posts.service';
import { PrismaService } from '../prisma/prisma.service';
import { toAuthor } from '../users/user.mapper';

const COMMENT_PAGE = 50;
const authorSelect = { select: { handle: true, displayName: true, role: true } } as const;

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly posts: PostsService,
    private readonly notifications: NotificationsService,
  ) {}

  async list(postId: string, cursor?: string): Promise<Page<CommentDto>> {
    await this.posts.assertExists(postId);
    const rows = await this.prisma.comment.findMany({
      where: { AND: [{ postId, deletedAt: null }, afterCursor(cursor, 'asc')] },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: COMMENT_PAGE + 1,
      include: { author: authorSelect },
    });
    return toPage(rows, COMMENT_PAGE, (c) => ({
      id: c.id,
      postId: c.postId,
      body: c.body,
      author: toAuthor(c.author),
      createdAt: c.createdAt.toISOString(),
    }));
  }

  async create(postId: string, authorId: string, input: CreateCommentInput): Promise<CommentDto> {
    await this.posts.assertExists(postId);
    const c = await this.prisma.$transaction(async (tx) => {
      const created = await tx.comment.create({
        data: { postId, authorId, body: input.body },
        include: { author: authorSelect },
      });
      await tx.post.update({ where: { id: postId }, data: { commentCount: { increment: 1 } } });
      await this.notifications.onComment(tx, authorId, postId, created.id);
      return created;
    });
    return { id: c.id, postId: c.postId, body: c.body, author: toAuthor(c.author), createdAt: c.createdAt.toISOString() };
  }

  async remove(id: string, user: AuthUser): Promise<void> {
    const c = await this.prisma.comment.findFirst({ where: { id, deletedAt: null } });
    if (!c) throw notFound('댓글을 찾을 수 없어요');
    if (c.authorId !== user.id && user.role !== 'ADMIN') throw forbidden();
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.comment.updateMany({ where: { id, deletedAt: null }, data: { deletedAt: new Date() } });
      if (count) await tx.post.update({ where: { id: c.postId }, data: { commentCount: { decrement: 1 } } });
    });
  }
}
