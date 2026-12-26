# Responsive Desktop Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** 폭 768px 이상에서 왼쪽 메뉴 + 피드 + (≥1024) 오른쪽 배틀·트렌드 패널, 그 아래는 지금 모바일 뷰.
**Architecture:** AppShell 하나에서 Tailwind `md`/`lg`/`xl` 클래스로 전환. 새 컴포넌트 SideNav, RightRail, 훅 useUnreadCount.
**Tech Stack:** Next.js 16, React 19, TanStack Query 5, Tailwind v4, Vitest.
**Spec:** docs/superpowers/specs/2026-12-26-responsive-desktop-design.md

## Global Constraints
- 색은 globals.css 토큰만(palette.test). 강한 색은 글쓰기 버튼(accent)·배틀(pop-yellow)·알림 배지만.
- 새 API 없음. 기존 클라이언트: getCurrentBattle, getTrendingVideos('MEME'), getUnreadNotificationCount.

## Review Focus
1. 비로그인: 알림·저장 없음, 프로필 자리에 로그인.
2. 넓은 화면에서 헤더·하단 탭·푸터가 숨겨지고 중복 기능이 없음.
3. 배틀 없음 / 트렌드 비어 있음 / API 실패 시 오른쪽 패널이 깨지지 않음.
4. 아이콘만 보이는 폭에서도 링크 이름이 있음(aria-label).
5. 현재 경로 표시(aria-current)가 /u/me, /battle/winners 같은 하위 경로에서도 맞음.

### Task 1: useUnreadCount + SideNav
- Create `lib/use-unread-count.ts` (NotificationBell의 쿼리·폴링을 옮김, `{ count }` 반환), `components/SideNav.tsx`, `components/SideNav.test.tsx`; NotificationBell이 훅 사용; icons에 SwordsIcon.
- Tests: 로그인 시 메뉴 순서·href(홈 /, 트렌드 /trending, 밈 배틀 /battle, 알림 /notifications, 저장 /me/bookmarks, 프로필 /u/:handle, 글쓰기 /write), 안 읽은 수 배지 aria-label "알림 3개 안 읽음", 비로그인 시 알림·저장 없음·로그인 링크, /battle/winners에서 밈 배틀 aria-current, 약관 링크.

### Task 2: RightRail
- Create `components/RightRail.tsx` + test. 배틀 있음: 주제·"마감까지 n일"·상위 3개 본문·/battle 링크. 없음: "다음 배틀 준비 중". 트렌드: MEME 상위 5개 제목, /trending 링크, 비면 섹션 숨김.

### Task 3: AppShell 배치
- AppShell: `md:` 이상 헤더·푸터 숨김, SideNav·RightRail 배치, BottomNav `md:hidden`, HomeStickers `lg:hidden`. AppShell 테스트 갱신(헤더 nav 테스트 → 사이드 메뉴 존재). 빌드·스크린샷 500/900/1100/1400px.
