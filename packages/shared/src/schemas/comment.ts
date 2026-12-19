import { z } from 'zod';
import { trimmedText } from './common.js';
import type { AuthorDto } from './user.js';

export const COMMENT_MAX = 300;

export const CreateCommentInput = z.object({ body: trimmedText(COMMENT_MAX) });
export type CreateCommentInput = z.infer<typeof CreateCommentInput>;

export interface CommentDto {
  id: string;
  postId: string;
  body: string;
  author: AuthorDto;
  createdAt: string;
}
