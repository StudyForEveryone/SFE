import { z } from 'zod';
import type { Role } from './common.js';

export const ADMIN_USERS_PAGE = 30;
export const ADMIN_SEARCH_MAX = 30;

export const AdminUserSort = z.enum(['recent', 'posts']);
export type AdminUserSort = z.infer<typeof AdminUserSort>;

export const AdminUsersQuery = z.object({
  sort: AdminUserSort.default('recent'),
  q: z
    .string()
    .trim()
    .max(ADMIN_SEARCH_MAX)
    .optional()
    .transform((v) => v || undefined),
  cursor: z.string().regex(/^\d+$/).optional(),
}).transform(({ q, cursor, ...rest }) => ({ ...rest, ...(q ? { q } : {}), ...(cursor ? { cursor } : {}) }));
export type AdminUsersQuery = z.infer<typeof AdminUsersQuery>;

/** 운영자 화면 회원 한 줄. 이메일은 저장하지 않으므로 없다. */
export interface AdminUserDto {
  handle: string;
  displayName: string;
  role: Role;
  provider: 'GOOGLE' | 'KAKAO' | 'DEV';
  crowned: boolean;
  postCount: number;
  createdAt: string;
}

export interface AdminStatsDto {
  totalUsers: number;
  /** 오늘(한국 시간) 가입 */
  newUsersToday: number;
  /** 최근 7일 / 그 전 7일 새 글 (삭제 제외) */
  postsLast7Days: number;
  postsPrev7Days: number;
  /** 오늘(한국 시간) 좋아요·댓글 */
  likesToday: number;
  commentsToday: number;
  /** 최근 7일 날짜별 가입 수, 오래된 날부터. date = 'YYYY-MM-DD'(한국 시간) */
  signupsLast7Days: { date: string; count: number }[];
}
