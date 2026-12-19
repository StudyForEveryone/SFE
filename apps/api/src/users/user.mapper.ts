import type { User } from '@prisma/client';
import type { AuthorDto, Me } from '@sfe/shared';

export const toMe = (u: User): Me => ({
  id: u.id,
  handle: u.handle,
  displayName: u.displayName,
  bio: u.bio,
  role: u.role,
});

export const toAuthor = (u: Pick<User, 'handle' | 'displayName' | 'role'>): AuthorDto => ({
  handle: u.handle,
  displayName: u.displayName,
  role: u.role,
});
