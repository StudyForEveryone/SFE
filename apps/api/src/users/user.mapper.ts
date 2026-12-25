import type { User } from '@prisma/client';
import type { AuthorDto, Me } from '@sfe/shared';

export const toMe = (u: User): Me => ({
  id: u.id,
  handle: u.handle,
  displayName: u.displayName,
  bio: u.bio,
  role: u.role,
});

/** 글·댓글·알림에 작성자를 붙일 때 고르는 필드. */
export const authorSelect = { handle: true, displayName: true, role: true, crownUntil: true } as const;

export type AuthorRow = Pick<User, 'handle' | 'displayName' | 'role' | 'crownUntil'>;

/** 왕관: 주간 밈 배틀 우승 후 7일. */
export const isCrowned = (crownUntil: Date | null, now: Date = new Date()) => !!crownUntil && crownUntil > now;

export const toAuthor = (u: AuthorRow): AuthorDto => ({
  handle: u.handle,
  displayName: u.displayName,
  role: u.role,
  crowned: isCrowned(u.crownUntil),
});
