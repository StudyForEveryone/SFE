# SFE MVP (Web + API) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 로컬에서 동작하는 SFE MVP — 짧은 글 피드 웹(Next.js) + REST API(NestJS) + PostgreSQL, CI 포함.

**Architecture:** pnpm/Turborepo 모노레포. `apps/api`(NestJS+Prisma)가 유일한 비즈니스 로직 보유자, `apps/web`(Next.js)은 `packages/shared`의 zod 스키마·API 클라이언트로 API를 호출. 인증은 Bearer JWT(웹·모바일 공용).

**Tech Stack:** Node 22, pnpm, Turborepo, NestJS, Prisma, PostgreSQL 16, Next.js(App Router), Tailwind CSS, TanStack Query, zod, Jest+Supertest, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-19-mvp-web-api-design.md`

## Global Constraints

- API prefix `/api/v1`, 에러 형식 `{ error: { code, message } }`.
- 글 본문 1~500자, 댓글 1~300자, handle `^[a-zA-Z0-9_]{3,20}$`.
- 카테고리 enum `STUDY|ADMISSION|CAREER` (표시명 공부법/입시/진로, "전체"=필터 없음).
- 피드 커서 페이지네이션(createdAt desc, id desc), 기본 limit 20, 최대 50.
- access 토큰 15분, refresh 토큰 14일·회전·DB에 해시 저장.
- dev-login은 `NODE_ENV !== 'production'`에서만 라우트 활성.
- 비로그인 읽기 허용; 쓰기/반응은 로그인 필요. 소프트 삭제된 글은 404.
- 웹 레이아웃 최대 폭 600px 가운데 컬럼, 한국어 UI.
- 포트: API 4000, Web 3000, Postgres 5432 (`postgresql://sfe:sfe@localhost:5432/sfe`, 테스트 DB `sfe_test`).

## Review Focus

1. 커서 경계: 같은 createdAt을 가진 글이 페이지 경계에 걸려도 중복·누락 없이 이어져야 함 → Task 4 테스트.
2. 좋아요/저장 연타(PUT 두 번, DELETE 두 번): 카운트가 1/0을 벗어나지 않아야 함 → Task 5 테스트.
3. 만료/폐기된 refresh 토큰 재사용: 401 → Task 3 테스트.
4. 삭제된 글에 댓글/좋아요 시도: 404 → Task 5 테스트.
5. 공백만 있는 본문("   "): 거부(trim 후 1자 이상) → Task 2 스키마 테스트.

---

### Task 1: 모노레포 뼈대 + 로컬 DB + CI 골격

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.gitignore`, `.prettierrc`, `.nvmrc`, `tsconfig.base.json`, `infra/docker-compose.yml`, `.github/workflows/ci.yml`, `.env.example`

**Interfaces:**
- Produces: 루트 스크립트 `pnpm dev | build | lint | typecheck | test`, `pnpm db:up` (docker compose up -d). Turbo 태스크 `dev, build, lint, typecheck, test`.

- [ ] Step 1: corepack으로 pnpm 활성화, 위 파일 작성. docker-compose는 postgres:16, 초기화 스크립트로 `sfe_test` DB도 생성.
- [ ] Step 2: `pnpm db:up && docker compose -f infra/docker-compose.yml ps` → postgres healthy.
- [ ] Step 3: ci.yml: postgres 서비스, pnpm 캐시, `pnpm install --frozen-lockfile`, `pnpm --filter api prisma:generate`, `pnpm --filter api prisma:migrate:deploy`(DATABASE_URL=sfe_test), `pnpm turbo lint typecheck test build`.
- [ ] Step 4: Commit `chore: monorepo scaffold, local postgres, CI skeleton`.

### Task 2: packages/shared — 스키마, 타입, API 클라이언트

**Files:**
- Create: `packages/shared/{package.json,tsconfig.json,vitest.config.ts}`, `src/index.ts`, `src/schemas/{auth,post,comment,user,common}.ts`, `src/client.ts`, `src/schemas/*.test.ts`, `src/client.test.ts`

**Interfaces:**
- Produces (zod + inferred types): `Category`, `CATEGORY_LABEL: Record<Category,string>`, `HandleSchema`, `DevLoginInput {handle}`, `TokenPair {accessToken, refreshToken}`, `AuthResult {tokens: TokenPair, user: Me}`, `Me {id, handle, displayName, bio, role}`, `UpdateMeInput {displayName?, bio?}`, `AuthorDto {handle, displayName, role}`, `PostDto` (spec §8), `CreatePostInput {category, body, youtubeUrl?}`, `CommentDto {id, body, author, createdAt}`, `CreateCommentInput {body}`, `ProfileDto {handle, displayName, bio, role, postCount, createdAt}`, `Page<T> {items: T[], nextCursor: string|null}`, `FeedQuery {category?, cursor?, limit?}`, `ApiError {error:{code,message}}`.
- `createApiClient(opts: { baseUrl: string; getAccessToken: () => string|null; onUnauthorized?: () => Promise<boolean> }): ApiClient` — 메서드: `devLogin, refresh, logout, getMe, updateMe, getFeed, createPost, getPost, deletePost, getComments, createComment, deleteComment, like, unlike, bookmark, unbookmark, getBookmarks, getProfile, getUserPosts`. 401이면 `onUnauthorized()`가 true일 때 1회 재시도. 실패 시 `ApiClientError {status, code, message}` throw.
- 패키지는 소스 그대로 export(`"main": "src/index.ts"`), web(transpilePackages)·api(ts-jest/tsconfig paths)에서 소비.

- [ ] Step 1: 실패 테스트: `CreatePostInput` — 500자 OK, 501자 거부, `"   "` 거부, youtubeUrl은 youtube.com/youtu.be만 허용; `HandleSchema` — `"ab"` 거부, `"a-b"` 거부, `"sfe_official"` OK; client — 401 후 onUnauthorized true면 재시도해 200 데이터 반환, false면 `ApiClientError(401)`.
- [ ] Step 2: `pnpm --filter shared test` → FAIL.
- [ ] Step 3: 구현.
- [ ] Step 4: PASS 확인. Commit `feat(shared): zod schemas and api client`.

### Task 3: API 뼈대 + Prisma + 인증

**Files:**
- Create: `apps/api/` Nest 프로젝트(`package.json`, `nest-cli.json`, `tsconfig*.json`, `jest` 설정), `prisma/schema.prisma`(spec §7 그대로), `src/main.ts`, `src/app.module.ts`, `src/prisma/prisma.service.ts`, `src/common/{zod.pipe.ts,http-exception.filter.ts,current-user.decorator.ts}`, `src/auth/{auth.module.ts,auth.controller.ts,auth.service.ts,jwt.guard.ts,optional-jwt.guard.ts,providers/auth-provider.ts,providers/dev.provider.ts}`, `src/users/{users.module.ts,me.controller.ts,users.controller.ts,users.service.ts}`, `test/helpers.ts`, `test/auth.e2e-spec.ts`

**Interfaces:**
- Consumes: shared 스키마.
- Produces: `JwtGuard`(req.user 없으면 401), `OptionalJwtGuard`(없어도 통과), `@CurrentUser(): {id, role} | undefined`, `ZodPipe(schema)`, `PrismaService`. 테스트 헬퍼 `createTestApp(): Promise<INestApplication>`, `resetDb(prisma)`, `login(app, handle, role?): Promise<{token, userId}>`. env: `DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET, CORS_ORIGIN, PORT`. 스크립트 `prisma:generate, prisma:migrate:deploy, db:migrate, db:seed, test:e2e`(test는 e2e 포함).
- `AuthProvider { name: 'DEV'|'KAKAO'|'GOOGLE'; verify(input): Promise<{providerId: string; suggestedHandle: string}> }`.

- [ ] Step 1: 실패 e2e: dev-login 새 handle → 201, user 생성, 토큰 2개; 같은 handle 재로그인 → 같은 userId; GET /me 토큰 없음 401, 있음 200; PATCH /me displayName 반영; refresh → 새 쌍, 이전 refresh 재사용 401; logout 후 refresh 401; handle `"a-b"` → 400 `{error:{code:'VALIDATION_ERROR'}}`; GET /users/:handle 200, 없는 handle 404.
- [ ] Step 2: `pnpm db:migrate` (첫 마이그레이션 `init`), `pnpm --filter api test` → FAIL.
- [ ] Step 3: 구현. JWT는 `@nestjs/jwt`; refresh 토큰은 랜덤 + sha256 해시 저장. CORS는 `CORS_ORIGIN`(기본 http://localhost:3000).
- [ ] Step 4: PASS. Commit `feat(api): nest scaffold, prisma schema, auth`.

### Task 4: API 글 (피드·작성·상세·삭제)

**Files:**
- Create: `apps/api/src/posts/{posts.module.ts,posts.controller.ts,posts.service.ts,post.mapper.ts,cursor.ts}`, `test/posts.e2e-spec.ts`

**Interfaces:**
- Produces: `toPostDto(post, viewerId?): PostDto`, `encodeCursor({createdAt,id}): string` / `decodeCursor(s)` (base64url JSON, 잘못된 값은 400), `PostsService.findFeed(query, viewerId?)`, `PostsService.findByAuthor(authorId, cursor, viewerId?)` (Task 5 프로필·북마크에서 재사용).

- [ ] Step 1: 실패 e2e: 비로그인 POST /posts 401; 501자 400; 작성 후 피드 맨 앞에 등장, likedByMe=false; category=ADMISSION 필터; **같은 createdAt 25개를 limit=10으로 3페이지 순회 시 중복·누락 없이 25개, 마지막 nextCursor null**; GET /posts/:id 200, 없는 id 404; 타인 삭제 403, ADMIN 삭제 204, 작성자 삭제 204 후 상세 404·피드에서 사라짐; 잘못된 cursor 400.
- [ ] Step 2: FAIL 확인.
- [ ] Step 3: 구현 (커서 조건: `createdAt < c.createdAt OR (createdAt = c.createdAt AND id < c.id)`, limit+1 조회로 다음 페이지 판정).
- [ ] Step 4: PASS. Commit `feat(api): posts feed with cursor pagination`.

### Task 5: API 댓글·좋아요·저장·프로필 글

**Files:**
- Create: `apps/api/src/comments/*`, `src/reactions/{reactions.module.ts,reactions.controller.ts,reactions.service.ts}`, `test/comments.e2e-spec.ts`, `test/reactions.e2e-spec.ts`
- Modify: `src/users/*` (GET /users/:handle/posts, GET /me/bookmarks, ProfileDto.postCount)

**Interfaces:**
- Consumes: `PostsService`, `toPostDto`, `cursor.ts`.

- [ ] Step 1: 실패 e2e: 댓글 작성 → commentCount 1, 목록 오래된 순; 301자 400; 타인 댓글 삭제 403, 본인 삭제 → commentCount 0; **PUT like 두 번 → likeCount 1, DELETE 두 번 → 0**, likedByMe 반영; bookmark 후 /me/bookmarks에 등장(저장한 순 최신 먼저), 해제 후 사라짐; **삭제된 글에 댓글/좋아요 → 404**; /users/:handle/posts 그 사람 글만.
- [ ] Step 2: FAIL 확인.
- [ ] Step 3: 구현 — 카운트 증감은 `$transaction`, 좋아요 생성은 중복 시 무시(createMany skipDuplicates 또는 P2002 처리) 후 실제 생성된 경우에만 증가.
- [ ] Step 4: PASS. Commit `feat(api): comments, likes, bookmarks, profile posts`.

### Task 6: 시드 데이터

**Files:**
- Create: `apps/api/prisma/seed.ts`, `apps/api/prisma/seed-data.ts`

- [ ] Step 1: 운영진 `sfe_official`(ADMIN, "SFE 운영진") + 선배 3명(`snu_senior`, `jungsi_win`, `career_note`) + 카드 25개(카테고리 고르게, 일반적·공개적 팁, 날짜는 "매년 ○월경"처럼 일반화, 일부 유튜브 링크 없음) + 댓글·좋아요 몇 개. createdAt은 최근 7일에 분산. 재실행 시 기존 시드 삭제 후 재생성(idempotent).
- [ ] Step 2: `pnpm --filter api db:seed && curl -s localhost:4000/api/v1/posts | head` → 20개 항목, nextCursor 존재.
- [ ] Step 3: Commit `feat(api): seed content`.

### Task 7: 웹 뼈대 + 인증 + 피드

**Files:**
- Create: `apps/web/` Next 프로젝트(Tailwind, ESLint, Vitest 설정), `src/app/{layout.tsx,page.tsx,providers.tsx,globals.css,login/page.tsx}`, `src/lib/{api.ts,auth-store.ts,server-api.ts,format.ts}`, `src/components/{AppShell.tsx,BottomNav.tsx,CategoryTabs.tsx,Feed.tsx,PostCard.tsx,YoutubeEmbed.tsx,RoleBadge.tsx}`, `src/components/PostCard.test.tsx`

**Interfaces:**
- Consumes: `createApiClient`, shared 타입.
- Produces: `useAuth(): { me: Me|null; login(handle): Promise<void>; logout(): Promise<void>; ready: boolean }`, 브라우저용 `api`(auth-store 토큰 사용, 401 시 refresh), 서버용 `serverApi`(토큰 없음, SSR 첫 페이지), `formatRelative(date): string`("방금", "5분", "2시간", "3일", 이후 `M월 D일`), `youtubeId(url): string|null`. `PostCard({post, onRequireLogin})`. env `NEXT_PUBLIC_API_URL`(기본 http://localhost:4000/api/v1).

- [ ] Step 1: 실패 테스트: PostCard — 본문·작성자·"운영진" 배지(role ADMIN일 때만) 렌더; 비로그인 ♡ 클릭 시 onRequireLogin 호출; youtubeUrl 있으면 iframe(youtube-nocookie) 렌더. `formatRelative`, `youtubeId` 단위 테스트.
- [ ] Step 2: `pnpm --filter web test` → FAIL.
- [ ] Step 3: 구현. `/`는 서버 컴포넌트에서 첫 페이지 fetch → `Feed`(useInfiniteQuery, initialData, IntersectionObserver). 탭은 `?c=STUDY|ADMISSION|CAREER`. 좋아요/저장은 낙관적 업데이트. `/login`은 handle 입력 + 카카오/구글 "준비 중" 비활성 버튼, 로그인 후 `?next=` 로 복귀.
- [ ] Step 4: PASS + `pnpm --filter web build` 성공. Commit `feat(web): app shell, auth, feed`.

### Task 8: 웹 글 상세·댓글·글쓰기·프로필·저장

**Files:**
- Create: `src/app/posts/[id]/page.tsx`, `src/app/write/page.tsx`, `src/app/u/[handle]/page.tsx`, `src/app/me/bookmarks/page.tsx`, `src/components/{Composer.tsx,CommentList.tsx,CommentForm.tsx,ProfileHeader.tsx,EditProfileForm.tsx}`, `src/components/Composer.test.tsx`

**Interfaces:**
- Consumes: Task 7의 `api`, `useAuth`, `PostCard`, `Feed`(쿼리 키/페처를 prop으로 받도록 일반화: `Feed({queryKey, fetchPage, initialPage?})`).

- [ ] Step 1: 실패 테스트: Composer — 카운터 "0 / 500", 501자 입력 시 제출 버튼 비활성·카운터 경고색, 카테고리 미선택 시 비활성, 제출 시 `onSubmit({category, body, youtubeUrl?})`.
- [ ] Step 2: FAIL 확인.
- [ ] Step 3: 구현. 상세는 SSR + `generateMetadata`(제목=본문 앞 40자, OG). 없는 글은 `notFound()`. 작성자/ADMIN에게 삭제 버튼. `/write`, `/me/bookmarks`는 비로그인 시 `/login?next=` 이동. 프로필은 본인일 때 편집 폼.
- [ ] Step 4: PASS + build. Commit `feat(web): post detail, comments, composer, profile, bookmarks`.

### Task 9: 마무리 — README, CI 통과, 브라우저 확인

**Files:**
- Modify: `README.md` (실행 방법: `corepack enable`, `pnpm i`, `pnpm db:up`, `cp .env.example ...`, `pnpm --filter api db:migrate && pnpm --filter api db:seed`, `pnpm dev`)

- [ ] Step 1: 클린 상태에서 README 절차대로 실행 → `pnpm turbo lint typecheck test build` 전부 통과.
- [ ] Step 2: 브라우저로 흐름 확인: 비로그인 피드 열람 → 탭 전환 → 무한 스크롤 → 상세 → ♡ 누르면 로그인 이동 → 로그인 → 글쓰기 → 피드 맨 위 확인 → 좋아요·저장 → 저장 목록 → 프로필, 모바일 폭(390px)에서 하단 탭바.
- [ ] Step 3: Commit `docs: local development guide`.
