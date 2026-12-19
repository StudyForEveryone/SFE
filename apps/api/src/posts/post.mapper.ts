import type { Post, User } from '@prisma/client';
import type { PostDto } from '@sfe/shared';
import { toAuthor } from '../users/user.mapper';

export type PostRow = Post & {
  author: Pick<User, 'handle' | 'displayName' | 'role'>;
  likes?: { userId: string }[];
  bookmarks?: { userId: string }[];
};

export const toPostDto = (p: PostRow): PostDto => ({
  id: p.id,
  category: p.category,
  body: p.body,
  youtubeUrl: p.youtubeUrl,
  author: toAuthor(p.author),
  likeCount: p.likeCount,
  commentCount: p.commentCount,
  likedByMe: (p.likes?.length ?? 0) > 0,
  bookmarkedByMe: (p.bookmarks?.length ?? 0) > 0,
  createdAt: p.createdAt.toISOString(),
});

/** 조회 시 작성자와 "내가 눌렀는지" 정보를 함께 가져오는 include. */
export function postInclude(viewerId?: string) {
  const mine = viewerId ? { where: { userId: viewerId }, select: { userId: true } } : false;
  return {
    author: { select: { handle: true, displayName: true, role: true } },
    likes: mine,
    bookmarks: mine,
  } as const;
}
