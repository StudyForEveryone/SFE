import { badRequest } from '../common/errors';

export interface CursorKey {
  createdAt: Date;
  id: string;
}

export function encodeCursor(key: CursorKey): string {
  return Buffer.from(JSON.stringify({ t: key.createdAt.toISOString(), id: key.id })).toString('base64url');
}

export function decodeCursor(cursor: string): CursorKey {
  try {
    const parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    const createdAt = new Date(parsed.t);
    if (typeof parsed.id !== 'string' || !parsed.id || Number.isNaN(createdAt.getTime())) throw new Error();
    return { createdAt, id: parsed.id };
  } catch {
    throw badRequest('INVALID_CURSOR', '잘못된 페이지 정보예요');
  }
}

/**
 * (createdAt, idField) 정렬에서 커서 "다음"에 오는 행 조건.
 * dir: desc=최신순, asc=오래된순. idField: 동률을 가르는 컬럼 (기본 id).
 */
export function afterCursor(cursor?: string, dir: 'asc' | 'desc' = 'desc', idField = 'id') {
  if (!cursor) return {};
  const c = decodeCursor(cursor);
  const op = dir === 'desc' ? 'lt' : 'gt';
  return {
    OR: [{ createdAt: { [op]: c.createdAt } }, { createdAt: c.createdAt, [idField]: { [op]: c.id } }],
  };
}

/** limit+1개를 조회한 결과를 페이지로 자른다. */
export function toPage<T extends CursorKey, R>(rows: T[], limit: number, map: (row: T) => R) {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  return {
    items: items.map(map),
    nextCursor: hasMore ? encodeCursor(items[items.length - 1]) : null,
  };
}
