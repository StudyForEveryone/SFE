import type { Post } from '@prisma/client';
import type { PostDto } from '@sfe/shared';
import { authorSelect, toAuthor, type AuthorRow } from '../users/user.mapper';

export type PostRow = Post & {
  author: AuthorRow;
  likes?: { userId: string }[];
  bookmarks?: { userId: string }[];
};

export const toPostDto = (p: PostRow): PostDto => ({
  id: p.id,
  body: p.body,
  youtubeUrl: p.youtubeUrl,
  author: toAuthor(p.author),
  likeCount: p.likeCount,
  commentCount: p.commentCount,
  likedByMe: (p.likes?.length ?? 0) > 0,
  bookmarkedByMe: (p.bookmarks?.length ?? 0) > 0,
  inBattle: p.battleTopicId !== null,
  createdAt: p.createdAt.toISOString(),
});

/** 조회 시 작성자와 "내가 눌렀는지" 정보를 함께 가져오는 include. */
export function postInclude(viewerId?: string) {
  const mine = viewerId ? { where: { userId: viewerId }, select: { userId: true } } : false;
  return {
    author: { select: authorSelect },
    likes: mine,
    bookmarks: mine,
  } as const;
}
