import { z } from 'zod';
import { trimmedText } from './common.js';
import type { PostDto } from './post.js';

export const BATTLE_ENTRY_MAX = 100;
export const BATTLE_ENTRIES_PER_USER = 3;
export const BATTLE_TITLE_MAX = 40;
export const BATTLE_DESCRIPTION_MAX = 100;

/** 'YYYY-MM-DD'가 월요일인지 (달력 날짜 그대로, 시간대 무관). */
export function isMonday(date: string): boolean {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 1;
}

/** 운영진이 미리 등록하는 주제. 그 주 월요일 0시(한국 시간)에 공개된다. */
export const CreateBattleTopicInput = z.object({
  startsOn: z.iso.date().refine(isMonday, '배틀은 월요일에 시작해요'),
  title: trimmedText(BATTLE_TITLE_MAX),
  description: z.string().trim().max(BATTLE_DESCRIPTION_MAX).optional(),
});
export type CreateBattleTopicInput = z.infer<typeof CreateBattleTopicInput>;

export const CreateBattleEntryInput = z.object({ body: trimmedText(BATTLE_ENTRY_MAX) });
export type CreateBattleEntryInput = z.infer<typeof CreateBattleEntryInput>;

export interface BattleTopicDto {
  id: string;
  title: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
  /** ISO 주차 (한국 시간 기준) */
  year: number;
  week: number;
  entryCount: number;
  closed: boolean;
}

export interface BattleWinnerDto {
  topic: BattleTopicDto;
  /** 참가작이 없던 주는 null */
  post: PostDto | null;
}

export interface CurrentBattleDto {
  /** 진행 중인 주제. 없으면 null ("다음 배틀 준비 중") */
  topic: BattleTopicDto | null;
  /** 좋아요 순(동점이면 먼저 올린 순), 최대 50개 */
  entries: PostDto[];
  /** 로그인한 사람이 이 주제에 올린 드립 수 */
  myEntryCount: number;
  lastWinner: BattleWinnerDto | null;
}
