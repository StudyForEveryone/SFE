# SFE MVP 개발 설계 — 웹(Next.js) + API(NestJS)

> 기획: [VISION.md](../../VISION.md), [MVP.md](../../MVP.md). 이 문서는 첫 개발 단계(로컬에서 동작하는 MVP)의 기술 설계다.

## 1. 의도

수험생이 "항상 켜두는 탭"으로 쓸 **숏폼형 짧은 글 피드**를 실제로 가입·글쓰기가 되는 형태로 만든다. 목표는 유저 1만 명을 모을 프로토타입. 웹을 먼저 만들고, 같은 API를 쓰는 모바일 앱(Expo)을 다음 단계에서 붙인다.

## 2. 목표 / 비목표 / 반목표

**목표**
- 로컬에서 `pnpm dev` 한 번으로 웹 + API + DB가 뜬다.
- 피드(카테고리 탭, 무한 스크롤), 짧은 글 작성(≤500자), 글 상세+댓글, 좋아요, 저장, 프로필.
- 비로그인 읽기 가능, 쓰기/반응은 로그인 필요.
- 운영진(ADMIN) 역할 + "운영진" 배지. 시드 카드 20~30개로 빈 피드 방지.
- GitHub Actions CI (lint, typecheck, test, build).

**비목표 (이번 단계에서 안 함)**
- 클라우드 배포, Terraform, CD (다음 단계).
- Expo 모바일 앱 (다음 단계, `apps/mobile`).
- 알림, 무료 강의 업로드, 검색, 신고/검증 배지, 이미지 업로드.
- 실제 카카오/구글 OAuth 키 연동 (구조만, 키 발급은 배포 단계).

**반목표 (돌아가도 실패인 것)**
- 글을 읽는 데 가입을 강요하는 구조.
- 웹 전용으로 API를 짜서 모바일 앱이 재사용 못 하는 구조 (Next.js API Route에 비즈니스 로직 넣기, 쿠키 전용 인증 등).
- PC에서 넓게 퍼지는 데스크톱 레이아웃 (가운데 세로 피드 유지).

## 3. 제약

- 1인 풀스택 개발. 비용 0원.
- Node 22, Docker 로컬 사용 가능. 패키지 매니저 pnpm(corepack).
- 같은 API를 웹과 모바일이 함께 쓴다 → 인증은 Bearer 토큰 기반.

## 4. 접근법 (검토한 것)

| 안 | 내용 | 결과 |
|---|---|---|
| A | Expo 하나로 웹/iOS/안드로이드 | 다음 단계로 보류 (웹 SEO 약함) |
| **B** | **Next.js 웹 + (나중) Expo 앱, API는 NestJS로 분리, 타입 공유** | **채택** — 인스타·트위터와 같은 "API 하나, 클라이언트 여럿" 구조. 웹 SEO 확보 |
| C | Next.js를 Capacitor로 감싸 앱 출시 | 탈락 — 앱 품질/스토어 심사 리스크 |

## 5. 기술 스택

| 영역 | 선택 |
|---|---|
| 모노레포 | pnpm workspaces + Turborepo |
| 웹 | Next.js (App Router, TypeScript), Tailwind CSS, TanStack Query |
| API | NestJS (TypeScript), Prisma ORM, PostgreSQL 16 |
| 공유 | `packages/shared`: zod 스키마, 타입, fetch 기반 API 클라이언트 |
| 인증 | JWT access(15분) + refresh(14일) 토큰. 개발용 간편 로그인(dev-login). OAuth 공급자 인터페이스만 마련 |
| 테스트 | API: Jest + Supertest (e2e는 실제 Postgres). shared: Vitest. 웹: Vitest + Testing Library(핵심 컴포넌트) |
| 품질 | ESLint, Prettier, TypeScript strict |
| 로컬 인프라 | `infra/docker-compose.yml` (Postgres) |
| CI | GitHub Actions: Postgres 서비스 컨테이너 + lint/typecheck/test/build |

## 6. 저장소 구조

```
SFE/
├─ apps/
│  ├─ web/                 # Next.js
│  │  └─ src/
│  │     ├─ app/           # 라우트: / (피드), /posts/[id], /write, /login, /u/[handle], /me/bookmarks
│  │     ├─ components/    # PostCard, Feed, CategoryTabs, Composer, CommentList, AppShell ...
│  │     └─ lib/           # api 클라이언트 인스턴스, auth 저장소, query hooks
│  └─ api/                 # NestJS
│     ├─ prisma/           # schema.prisma, migrations, seed.ts
│     └─ src/
│        ├─ auth/  users/  posts/  comments/  reactions/
│        ├─ prisma/        # PrismaService
│        └─ common/        # guards, zod 파이프, 에러 필터
├─ packages/
│  └─ shared/src/          # schemas/, types, client.ts
├─ infra/docker-compose.yml
├─ .github/workflows/ci.yml
├─ turbo.json, pnpm-workspace.yaml, package.json
└─ docs/
```

## 7. 데이터 모델 (Prisma)

- **User**: id(cuid), handle(unique, 영문/숫자/_ 3~20), displayName, bio?, role(USER|ADMIN), provider(DEV|KAKAO|GOOGLE), providerId, createdAt. (provider, providerId) unique.
- **Post**: id, authorId, category(STUDY|ADMISSION|CAREER), body(≤500자), youtubeUrl?, likeCount, commentCount, createdAt, deletedAt?. 인덱스: (createdAt desc, id), (category, createdAt desc).
- **Comment**: id, postId, authorId, body(≤300자), createdAt, deletedAt?.
- **Like**: (userId, postId) PK, createdAt.
- **Bookmark**: (userId, postId) PK, createdAt.
- **RefreshToken**: id, userId, tokenHash, expiresAt, revokedAt?.

카운트는 Post에 비정규화(like/comment 생성·삭제 시 트랜잭션으로 증감) — 피드 조회를 단순·빠르게.

카테고리 표시명: STUDY=공부법, ADMISSION=입시, CAREER=진로. "전체"는 필터 없음.

## 8. API (REST, prefix `/api/v1`)

요청/응답 형식은 `packages/shared`의 zod 스키마가 단일 기준. 에러는 `{ error: { code, message } }`.

| 메서드 | 경로 | 인증 | 설명 |
|---|---|---|---|
| POST | /auth/dev-login | - | `{handle}` → 사용자 없으면 생성, 토큰 발급. `NODE_ENV!=production`에서만 활성 |
| POST | /auth/refresh | - | refresh 토큰 회전 |
| POST | /auth/logout | O | refresh 토큰 폐기 |
| GET | /me | O | 내 정보 |
| PATCH | /me | O | displayName, bio 수정 |
| GET | /posts?category=&cursor=&limit= | 선택 | 피드. 커서 기반(createdAt+id), 기본 20. 로그인 시 likedByMe/bookmarkedByMe 포함 |
| POST | /posts | O | 글 작성 (body ≤500, category, youtubeUrl?) |
| GET | /posts/:id | 선택 | 글 상세 |
| DELETE | /posts/:id | O | 작성자 또는 ADMIN, 소프트 삭제 |
| GET | /posts/:id/comments?cursor= | - | 댓글 (오래된 순) |
| POST | /posts/:id/comments | O | 댓글 작성 |
| DELETE | /comments/:id | O | 작성자 또는 ADMIN |
| PUT/DELETE | /posts/:id/like | O | 좋아요/취소 (멱등) |
| PUT/DELETE | /posts/:id/bookmark | O | 저장/취소 (멱등) |
| GET | /me/bookmarks?cursor= | O | 저장한 글 |
| GET | /users/:handle | - | 프로필 |
| GET | /users/:handle/posts?cursor= | - | 그 사람 글 |

PostDto: `{ id, category, body, youtubeUrl, author: { handle, displayName, role }, likeCount, commentCount, likedByMe, bookmarkedByMe, createdAt }`.

## 9. 인증 설계

- API는 `Authorization: Bearer <access>`만 신뢰 (웹·모바일 공용).
- 웹은 access는 메모리, refresh는 localStorage에 저장하고 401 시 자동 refresh 1회 재시도. (배포 단계에서 httpOnly 쿠키 BFF로 강화 검토 — 비고)
- OAuth: `AuthProvider` 인터페이스(`verify(code) → {providerId, suggestedName}`)를 두고 DEV 구현만 이번에 작성. 카카오/구글은 배포 단계에서 구현.
- 시드 운영진 계정: handle `sfe_official`, role ADMIN.

## 10. 웹 화면

- **AppShell**: 최대 폭 600px 가운데 컬럼. 상단 바(SFE 로고, 로그인/프로필). 모바일 폭에서는 하단 탭바(홈/글쓰기/저장/프로필), PC에서는 같은 컬럼 + 좌측 간단 내비.
- **피드 `/`**: 카테고리 탭(전체/공부법/입시/진로, URL `?c=`), PostCard 목록, 무한 스크롤(IntersectionObserver). 첫 페이지는 서버 렌더링(SEO), 이후 클라이언트 fetch.
- **PostCard**: 작성자(운영진 배지), 상대 시간, 본문(줄바꿈 유지), 유튜브 링크면 임베드, ♡/💬/🔖. 비로그인 상태에서 반응 누르면 로그인 페이지로.
- **글 상세 `/posts/[id]`**: 서버 렌더링 + 메타태그(OG), 댓글 목록 + 입력.
- **글쓰기 `/write`**: 카테고리 선택, textarea(글자 수 카운터 500), 유튜브 URL 선택 입력.
- **로그인 `/login`**: 개발 단계에서는 handle 입력 → dev-login. 카카오/구글 버튼 자리는 "준비 중" 표시.
- **프로필 `/u/[handle]`**, **저장한 글 `/me/bookmarks`**.
- 톤: 밝고 가벼운 Z세대 감성, 한국어 UI, 시스템 폰트(Pretendard는 CDN 사용 가능하면 적용).

## 11. 시드 데이터

`apps/api/prisma/seed.ts`: 운영진 1명 + 선배 예시 계정 3명, 카테고리별 고르게 25개 내외의 짧은 카드(대입 일정 요약, 공부법 팁, 진로 탐색 팁 등 공개적·일반적 내용), 일부 댓글/좋아요. 사실 정보(날짜 등)는 "예시" 수준으로 일반화해 오정보를 피한다.

## 12. 테스트 전략

- API e2e(Supertest + 실제 Postgres 테스트 DB): 인증 흐름, 피드 페이지네이션/카테고리, 글 작성 검증(501자 거부), 권한(타인 글 삭제 403), 좋아요 멱등·카운트.
- shared: 스키마 단위 테스트.
- web: PostCard·Composer 렌더/동작 테스트 소수. 마지막에 실제 브라우저로 주요 흐름 수동 확인.

## 13. CI

`.github/workflows/ci.yml` — push(main)·PR 시: pnpm install(캐시) → prisma generate → migrate deploy(Postgres 서비스) → `turbo lint typecheck test build`.

## 14. 빌더 재량 / 내 판단으로 정한 것

- 패키지 버전은 작성 시점 최신 안정판.
- 소프트 삭제된 글은 피드/상세에서 404.
- 레이트 리밋은 이번 단계에서 생략(배포 단계에서 추가).
- 프로필 편집 UI는 최소(이름/소개).
- 웹 refresh 토큰 localStorage 저장은 MVP 편의상 선택 — 배포 단계 보안 강화 항목으로 남김.
