# 알림 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 내 글에 달린 좋아요·댓글을 사이트 안에서 알린다.
**Architecture:** `Notification` 테이블에 좋아요·댓글이 생길 때 같은 트랜잭션에서 기록하고, 읽을 때 좋아요를 글별로 묶는다. 웹은 헤더 종(1분 폴링)과 `/notifications` 페이지.
**Tech Stack:** NestJS 11 + Prisma 6, zod 4 shared, Next.js 16 + TanStack Query 5.
**Spec:** docs/superpowers/specs/2026-12-25-notifications-design.md

## Global Constraints
- 종류 `LIKE` | `COMMENT`. 자기 글에 자기 행동은 기록하지 않는다.
- 보관 30일. 목록 최대 50개(묶은 뒤). 배지 "99+" 상한.
- 폴링 60초, 탭 포커스 시 갱신, 백그라운드 폴링 없음.
- 색은 팔레트 토큰만 (palette.test).

## Review Focus
1. 좋아요→취소→좋아요 반복: 알림은 최대 1개, 안 읽은 수도 1.
2. 내가 내 글에 좋아요·댓글: 알림 없음.
3. 댓글 삭제·글 삭제 후: 목록과 안 읽은 수에서 빠짐.
4. 다른 사람 알림은 절대 보이지 않음 / 비로그인 401.
5. 읽음 처리 후 새 알림만 안 읽음으로 셈.

### Task 1: Shared schemas + client
**Files:** Create `packages/shared/src/schemas/notification.ts`, test `notification.test.ts`; modify `index.ts`, `client.ts`, `client.test.ts`.
**Produces:** `NotificationDto = LikeNotificationDto | CommentNotificationDto`; `NotificationsDto { items }`; `UnreadCountDto { count }`; client `getNotifications()`, `getUnreadNotificationCount()`, `markNotificationsRead()` → `GET /notifications`, `GET /notifications/unread-count`, `POST /notifications/read`.
- [ ] failing client test (paths/methods) → implement → pass → commit.

### Task 2: API
**Files:** schema + migration, `src/notifications/*`, modify reactions/comments services+modules, `app.module.ts`, `test/helpers.ts`, `test/notifications.e2e-spec.ts`.
- [ ] e2e tests for every Review Focus item + grouping ("외 N명", 최신 actor 먼저) + 401 → RED.
- [ ] Implement `NotificationsService.{onLike(tx), onUnlike(tx), onComment(tx), list, unreadCount, markAllRead}` → GREEN, full suite, commit.

### Task 3: Web
**Files:** `NotificationBell.tsx` (+test), `app/notifications/page.tsx`, `NotificationsView.tsx` (+test), `icons.tsx` (BellIcon), `AppShell.tsx`.
- [ ] tests: bell hidden when logged out; badge shows count and "99+"; view renders grouped like text, comment text, links to post, calls markRead → RED → implement → GREEN → lint/typecheck/build → commit.
