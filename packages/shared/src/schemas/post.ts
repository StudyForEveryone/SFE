import { z } from 'zod';
import { Category, CursorQuery, trimmedText } from './common.js';
import type { AuthorDto } from './user.js';

export const POST_MAX = 500;

const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);

export const YoutubeUrl = z.string().refine((v) => {
  try {
    const u = new URL(v);
    return (u.protocol === 'https:' || u.protocol === 'http:') && YOUTUBE_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}, '유튜브 링크만 넣을 수 있어요');

export const CreatePostInput = z.object({
  category: Category,
  body: trimmedText(POST_MAX),
  youtubeUrl: YoutubeUrl.optional(),
});
export type CreatePostInput = z.infer<typeof CreatePostInput>;

export const FeedQuery = CursorQuery.extend({ category: Category.optional() });
export type FeedQuery = z.input<typeof FeedQuery>;

export interface PostDto {
  id: string;
  category: Category;
  body: string;
  youtubeUrl: string | null;
  author: AuthorDto;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  bookmarkedByMe: boolean;
  createdAt: string;
}
