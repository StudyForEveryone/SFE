import { z } from 'zod';
import { HandleSchema, type Me } from './user.js';

export const DevLoginInput = z.object({ handle: HandleSchema });
export type DevLoginInput = z.infer<typeof DevLoginInput>;

export const GoogleLoginInput = z.object({ idToken: z.string().min(1).max(4096) });
export type GoogleLoginInput = z.infer<typeof GoogleLoginInput>;

export const RefreshInput = z.object({ refreshToken: z.string().min(1) });
export type RefreshInput = z.infer<typeof RefreshInput>;

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult {
  tokens: TokenPair;
  user: Me;
}
