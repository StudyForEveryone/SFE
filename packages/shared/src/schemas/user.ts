import { z } from 'zod';
import { Role } from './common.js';

export const HandleSchema = z.string().regex(/^[a-zA-Z0-9_]{3,20}$/, '영문, 숫자, _ 3~20자');

export const UpdateMeInput = z.object({
  displayName: z.string().trim().min(1).max(30).optional(),
  bio: z.string().trim().max(160).optional(),
});
export type UpdateMeInput = z.infer<typeof UpdateMeInput>;

export interface Me {
  id: string;
  handle: string;
  displayName: string;
  bio: string | null;
  role: Role;
}

export interface AuthorDto {
  handle: string;
  displayName: string;
  role: Role;
}

export interface ProfileDto {
  handle: string;
  displayName: string;
  bio: string | null;
  role: Role;
  postCount: number;
  createdAt: string;
}
