# 주간 밈 배틀 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 주간 드립 배틀(주제·참가·순위·마감·왕관·알림)과 홈 입구.
**Architecture:** `BattleTopic` 테이블 + `Post.battleTopicId`(참가작은 글). 마감은 선점(updateMany closedAt null→now) 후 우승 결정·왕관·알림. 웹은 홈 1:1 스티커, `/battle`, `/battle/winners`.
**Tech Stack:** NestJS 11 + Prisma 6, zod 4 shared, Next.js 16 + TanStack Query 5, Terraform.
**Spec:** docs/superpowers/specs/2026-12-25-weekly-meme-battle-design.md

## Global Constraints
- KST 기준 주: 월 00:00 ~ 다음 월 00:00. 주제 시작일은 월요일만.
- 드립 ≤100자, 1인 3개/주제, 기간 밖 참가 거부.
- 마감: 좋아요 최다, 동점=먼저 올린 글. 왕관 7일. 결과 알림은 참가자(중복 제거) 전원.
- 스케줄러 `5 0 * * 1` Asia/Seoul, `POST /battles/close`, OIDC(기존 CronGuard).
- 색은 팔레트 토큰만.

## Review Focus
1. 마감이 두 번 동시에 돌아도 우승·알림은 한 번.
2. 마감 시각 직후 참가 거부, 직전 참가 허용.
3. 4번째 드립 거부, 다른 주제엔 다시 3개.
4. 참가작 0개 주제 마감 시 오류 없이 우승자 없음.
5. 운영진 아닌 사람의 주제 등록/삭제 403, 시작한 주제 삭제 거부.

### Task 1: Shared
schemas/battle.ts (CreateBattleTopicInput, CreateBattleEntryInput, BattleTopicDto, CurrentBattleDto, BattleWinnerDto), AuthorDto.crowned, PostDto.inBattle, BattleResultNotificationDto, client methods. Failing client test first.

### Task 2: API battles
schema+migration, author select with crownUntil, BattlesService/Controller (current, entries, topics admin, winners, close), lazy close, notifications BATTLE_RESULT, CronGuard reuse. e2e for every Review Focus item first.

### Task 3: Web
Home 1:1 stickers, /battle (topic card + countdown + entry box + ranked list + admin section), /battle/winners, #밈배틀 chip, 👑 next to names, BATTLE_RESULT notification text. Tests first.

### Task 4: Infra
google_cloud_scheduler_job.battle_close + README. fmt/validate/plan.
