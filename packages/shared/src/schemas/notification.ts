import { z } from 'zod';
import type { AuthorDto } from './user.js';

/** 읽음 처리: 사용자가 실제로 본 가장 최신 알림 시각까지만. 그 뒤에 온 알림은 안 읽음으로 남는다. */
export const MarkNotificationsReadInput = z.object({ before: z.iso.datetime() });
export type MarkNotificationsReadInput = z.infer<typeof MarkNotificationsReadInput>;

export type NotificationType = 'LIKE' | 'COMMENT' | 'BATTLE_RESULT';

/** 알림이 가리키는 글: 첫 줄만 짧게. */
export interface NotificationPostDto {
  id: string;
  excerpt: string;
}

/** 한 글에 달린 좋아요를 묶은 알림. actors는 최근에 누른 사람부터 최대 2명. */
export interface LikeNotificationDto {
  type: 'LIKE';
  /** 묶음 키 (like:<postId>) */
  id: string;
  post: NotificationPostDto;
  actors: AuthorDto[];
  actorCount: number;
  createdAt: string;
  unread: boolean;
}

export interface CommentNotificationDto {
  type: 'COMMENT';
  id: string;
  post: NotificationPostDto;
  actor: AuthorDto;
  commentExcerpt: string;
  createdAt: string;
  unread: boolean;
}

/** 참가한 밈 배틀의 결과. post는 우승 글. */
export interface BattleResultNotificationDto {
  type: 'BATTLE_RESULT';
  id: string;
  post: NotificationPostDto;
  topicTitle: string;
  winner: AuthorDto;
  /** 받는 사람이 우승자인지 */
  won: boolean;
  createdAt: string;
  unread: boolean;
}

export type NotificationDto = LikeNotificationDto | CommentNotificationDto | BattleResultNotificationDto;

export interface NotificationsDto {
  items: NotificationDto[];
}

export interface UnreadCountDto {
  count: number;
}
