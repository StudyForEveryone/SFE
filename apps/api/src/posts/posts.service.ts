import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { CreatePostInput, FeedQuery, Page, PostDto } from '@sfe/shared';
import type { AuthUser } from '../common/current-user.decorator';
import { forbidden, notFound } from '../common/errors';
import { PrismaService } from '../prisma/prisma.service';
import { afterCursor, toPage } from './cursor';
import { postInclude, toPostDto, type PostRow } from './post.mapper';

type ParsedFeedQuery = Omit<FeedQuery, 'limit'> & { limit: number };

@Injectable()
export class PostsService {
  constructor(private readonly prisma: PrismaService) {}

  /** 삭제되지 않은 글을 (createdAt, id) 내림차순 커서 페이지로 조회. */
  async findPage(
    where: Prisma.PostWhereInput,
    query: { cursor?: string; limit: number },
    viewerId?: string,
  ): Promise<Page<PostDto>> {
    const rows = (await this.prisma.post.findMany({
      where: { AND: [where, { deletedAt: null }, afterCursor(query.cursor)] },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
      include: postInclude(viewerId),
    })) as PostRow[];
    return toPage(rows, query.limit, toPostDto);
  }

  findFeed(query: ParsedFeedQuery, viewerId?: string) {
    return this.findPage(query.category ? { category: query.category } : {}, query, viewerId);
  }

  findByAuthor(authorId: string, query: { cursor?: string; limit: number }, viewerId?: string) {
    return this.findPage({ authorId }, query, viewerId);
  }

  async create(authorId: string, input: CreatePostInput): Promise<PostDto> {
    const post = (await this.prisma.post.create({
      data: { authorId, category: input.category, body: input.body, youtubeUrl: input.youtubeUrl ?? null },
      include: postInclude(authorId),
    })) as PostRow;
    return toPostDto(post);
  }

  async findOne(id: string, viewerId?: string): Promise<PostDto> {
    const post = (await this.prisma.post.findFirst({
      where: { id, deletedAt: null },
      include: postInclude(viewerId),
    })) as PostRow | null;
    if (!post) throw notFound('글을 찾을 수 없어요');
    return toPostDto(post);
  }

  /** 삭제되지 않은 글이 존재하는지 확인 (없으면 404). */
  async assertExists(id: string): Promise<void> {
    const count = await this.prisma.post.count({ where: { id, deletedAt: null } });
    if (count === 0) throw notFound('글을 찾을 수 없어요');
  }

  async remove(id: string, user: AuthUser): Promise<void> {
    const post = await this.prisma.post.findFirst({ where: { id, deletedAt: null } });
    if (!post) throw notFound('글을 찾을 수 없어요');
    if (post.authorId !== user.id && user.role !== 'ADMIN') throw forbidden();
    await this.prisma.post.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
