import { z } from 'zod';

export const Category = z.enum(['STUDY', 'ADMISSION', 'CAREER']);
export type Category = z.infer<typeof Category>;

export const CATEGORY_LABEL: Record<Category, string> = {
  STUDY: '공부법',
  ADMISSION: '입시',
  CAREER: '진로',
};

export const Role = z.enum(['USER', 'ADMIN']);
export type Role = z.infer<typeof Role>;

export const CursorQuery = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type CursorQuery = z.infer<typeof CursorQuery>;

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export interface ApiError {
  error: { code: string; message: string };
}

/** trim 후 1자 이상, max자 이하 */
export const trimmedText = (max: number) => z.string().trim().min(1).max(max);
