import type { AuthorDto } from './user.js';

export type NotificationType = 'LIKE' | 'COMMENT';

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

export type NotificationDto = LikeNotificationDto | CommentNotificationDto;

export interface NotificationsDto {
  items: NotificationDto[];
}

export interface UnreadCountDto {
  count: number;
}
