# 트렌드 탭 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 하단 메뉴에 "트렌드" 탭을 추가한다. YouTube 인기·밈 영상을 3시간마다 자동으로 수집해 보여주고, 최근 7일 동안 SFE에서 좋아요를 많이 받은 유튜브 링크 글도 함께 보여준다.

**Architecture:**
- **API:** NestJS API에 `trending` 모듈을 추가한다. 수집기는 주입 가능한 `YoutubeClient` 인터페이스를 통해 YouTube Data API v3를 부르고, 결과를 Prisma 테이블에 저장한다.
- **수집 실행:** Cloud Scheduler가 OIDC 토큰을 담아 `POST /trending/refresh`를 부른다.
- **웹:** `/trending` 페이지를 추가한다. 첫 화면은 서버에서 그리고, 영상 카드는 누르면 재생기로 바뀐다.

**Tech Stack:** NestJS 11, Prisma 6, PostgreSQL, google-auth-library, Next.js 16 / React 19 / TanStack Query 5, zod 4, Terraform google provider 8, Jest, Vitest

**Spec:** `docs/superpowers/specs/2026-12-21-trending-tab-design.md`

## Global Constraints

- 이메일 저장 금지. 비밀값은 저장소·Terraform state·로그에 남기지 않는다.
- **YouTube 호출과 필터링**
  - 인기: `videos.list` `chart=mostPopular` `regionCode=KR` `maxResults=50`
  - 밈: `search.list` `q=밈` `type=video` `videoDuration=short` `regionCode=KR` `relevanceLanguage=ko` `safeSearch=strict` `order=viewCount` `publishedAfter=지금-7일` `maxResults=25`
  - 상세 조회: `videos.list` `part=snippet,statistics,contentDetails,status`
  - 저장하지 않는 영상: `contentDetails.contentRating.ytRating === 'ytAgeRestricted'`, `status.embeddable === false`, KR 지역 차단(`regionRestriction.blocked`에 KR 포함, 또는 `allowed`가 있는데 KR 미포함)
- **보관:** 화면에는 출처별 가장 최근 수집분만 보여준다. 마지막 등장 후 7일 지난 영상 행은 수집할 때 삭제한다.
- **SFE 밈 목록:** `youtubeUrl` 있음, 삭제 안 됨, 최근 7일, `likeCount` 내림차순 → `createdAt` 내림차순, 최대 20개
- **권한과 레이트 리밋**
  - 숨기기·숨김 해제는 ADMIN 전용이고 `@WriteThrottle()`을 적용한다.
  - 수집 엔드포인트는 다음 조건을 모두 만족할 때만 실행된다: 유효한 OIDC 토큰, `aud`가 `CRON_AUDIENCE`와 같음, `email`이 `CRON_SERVICE_ACCOUNT`와 같음, `email_verified`가 참. `YOUTUBE_API_KEY`·`CRON_AUDIENCE`·`CRON_SERVICE_ACCOUNT` 중 하나라도 없으면 404.
- **수집 주기:** `0 */3 * * *`, `Asia/Seoul`
- **웹**
  - 하단 메뉴 순서: 홈 · 트렌드 · 글쓰기 · 저장 · 프로필
  - 트렌드의 기본 하위 탭은 **밈**. 영상 재생은 `youtube-nocookie.com` 임베드로 한다.
  - "YouTube 제공" 표시와 YouTube 약관 링크(`https://www.youtube.com/t/terms`)를 넣는다.
- **법률 문서:** 개인정보처리방침과 이용약관에 YouTube API 서비스 사용 사실과 Google 개인정보처리방침 링크(`https://policies.google.com/privacy`)를 추가하고, 시행일을 출시일(병합일)로 바꾼다.
- **배포 순서** (README에 명시): ① YouTube API 키 발급 → ② 비밀 그릇 생성 후 값 넣기 → ③ Terraform 전체 적용 → ④ 코드 병합·배포

## Review Focus

1. **수집 도중 YouTube 오류나 할당량 초과**
   - 한 출처가 실패하면 그 출처는 이전 목록을 유지하고, 다른 출처는 정상적으로 갱신된다.
   - 엔드포인트는 요청을 받는 데는 성공하고, 응답에 출처별 성공·실패를 담는다.
2. **숨긴 영상이 다시 수집될 때**
   - 같은 출처로 다시 들어와도, 다른 출처로 들어와도 계속 숨김 상태다.
3. **연령 제한, 외부 재생 불가, 한국 차단 영상**
   - 어느 출처에서 들어오든 저장되지 않는다.
4. **잘못된 호출**
   - 토큰 없음, 잘못된 토큰, 다른 서비스 계정의 토큰, 일반 로그인 JWT로 호출하면 404를 주고 YouTube를 호출하지 않는다.
5. **오래된 데이터 정리**
   - 마지막 등장 후 7일이 지난 영상 행은 수집할 때 삭제된다. 숨김 목록은 삭제되지 않는다.

---

### Task 1: 공용 타입과 API 클라이언트

**Files:**
- Create: `packages/shared/src/schemas/trending.ts`, `packages/shared/src/schemas/trending.test.ts`
- Modify: `packages/shared/src/index.ts`, `packages/shared/src/client.ts`, `packages/shared/src/client.test.ts`

**Interfaces:**
- Produces:
  - `TrendingSource = z.enum(['MEME','POPULAR'])`
  - `TrendingVideosQuery = z.object({ source: TrendingSource.default('MEME') })`
  - `interface TrendingVideoDto { youtubeId: string; title: string; channelTitle: string; thumbnailUrl: string; viewCount: number; publishedAt: string; rank: number; hidden: boolean }`
  - `interface TrendingVideosDto { source: TrendingSource; refreshedAt: string | null; items: TrendingVideoDto[] }`
- Client methods:
  - `getTrendingVideos(source?: TrendingSource): Promise<TrendingVideosDto>` → `GET /trending/videos?source=`
  - `getTrendingPosts(): Promise<PostDto[]>` → `GET /trending/posts`
  - `hideTrendingVideo(youtubeId)` → `PUT /trending/videos/:id/hidden`
  - `unhideTrendingVideo(youtubeId)` → `DELETE /trending/videos/:id/hidden`

- [ ] **Step 1: 실패하는 테스트 작성**
  - `trending.test.ts`
    - 소스 값이 없으면 `MEME`가 기본이다.
    - `'TIKTOK'`은 거부한다.
  - `client.test.ts`
    - `getTrendingVideos('POPULAR')`은 `http://x/api/v1/trending/videos?source=POPULAR`를 부른다.
    - `hideTrendingVideo('a b')`는 `PUT .../trending/videos/a%20b/hidden`을 부른다.
- [ ] **Step 2:** `pnpm --filter @sfe/shared test` 실행 → 기대 결과: FAIL (모듈 또는 메서드 없음)
- [ ] **Step 3: 구현**
  - `trending.ts`를 작성한다.
  - `index.ts`에서 `trending.js`를 내보낸다.
  - 클라이언트 메서드 4개를 추가한다.
- [ ] **Step 4:** 같은 명령 실행 → 기대 결과: PASS
- [ ] **Step 5: 커밋** `feat(shared): trending types and client methods`

### Task 2: 데이터 모델과 YouTube 수집기

**Files:**
- Modify: `apps/api/prisma/schema.prisma`, `apps/api/test/helpers.ts` (`resetDb`가 새 테이블도 비우도록)
- Create: 마이그레이션 `*_trending`, `apps/api/src/trending/youtube.client.ts`, `apps/api/src/trending/youtube-filter.ts`, `apps/api/src/trending/youtube-filter.spec.ts`

**Interfaces:**
- **Prisma 모델**
  - `TrendingVideo`: `source TrendingSource`, `youtubeId String`, `title`, `channelTitle`, `thumbnailUrl`, `viewCount Int`, `publishedAt DateTime`, `rank Int`, `lastSeenAt DateTime`
  - 기본키: `@@id([source, youtubeId])`
  - 인덱스: `@@index([source, lastSeenAt])`
  - `HiddenTrendingVideo { youtubeId String @id; hiddenAt DateTime @default(now()) }`
  - enum `TrendingSource { MEME POPULAR }`
- **`youtube.client.ts`**
  - `interface YoutubeVideo { id; title; channelTitle; thumbnailUrl; viewCount: number; publishedAt: string; ageRestricted: boolean; embeddable: boolean; regionBlocked: { blocked?: string[]; allowed?: string[] } }`
  - `interface YoutubeClient { popular(): Promise<YoutubeVideo[]>; memes(): Promise<YoutubeVideo[]> }`
  - `const YOUTUBE_CLIENT = Symbol('YOUTUBE_CLIENT')`
  - `class YoutubeDataApiClient implements YoutubeClient`
    - 전역 `fetch`와 `config.youtubeApiKey`를 사용한다.
    - Global Constraints의 파라미터 그대로 호출한다. 밈은 검색 결과 ID로 상세 조회를 한 번 더 한다.
    - 응답이 2xx가 아니면 throw한다.
    - 썸네일은 `high`, `medium`, `default` 순서로 있는 것을 쓴다.
- **`youtube-filter.ts`**: `isShowable(v: YoutubeVideo): boolean`

- [ ] **Step 1: 실패하는 테스트 작성** (`youtube-filter.spec.ts`)
  - 정상 영상 → true
  - `ageRestricted` → false
  - `embeddable: false` → false
  - `blocked: ['KR']` → false
  - `allowed: ['US']` → false
  - `allowed: ['KR','US']` → true
- [ ] **Step 2:** `pnpm --filter api test -- youtube-filter` 실행 → 기대 결과: FAIL
- [ ] **Step 3: 구현**
  - `isShowable`을 구현한다.
  - `YoutubeDataApiClient`를 구현한다. 응답 JSON을 `YoutubeVideo`로 바꾸는 매핑 함수는 export해서 테스트할 수 있게 한다.
  - Prisma 모델을 추가한다.
  - `prisma migrate diff --from-schema-datasource ... --to-schema-datamodel ... --script`로 마이그레이션을 만든다.
  - 로컬 `sfe` DB와 테스트 `sfe_test` DB 둘 다에 `migrate deploy`를 실행한다.
- [ ] **Step 4: 매핑 테스트 추가**
  - 실제 응답 모양의 JSON 조각을 넣는다(`contentRating.ytRating`, `status.embeddable`, `regionRestriction`, 문자열 `viewCount`).
  - `YoutubeVideo`로 올바르게 바뀌는지 확인한다.
  - 실행 → 기대 결과: PASS
- [ ] **Step 5: 커밋** `feat(api): trending data model and YouTube client`

### Task 3: 트렌드 API (수집, 목록, 숨기기)

**Files:**
- Create: `apps/api/src/trending/trending.module.ts`, `trending.service.ts`, `trending.controller.ts`, `cron.guard.ts`, `apps/api/test/trending.e2e-spec.ts`
- Modify: `apps/api/src/app.module.ts`, `apps/api/src/config.ts`, `apps/api/.env.example`

**Interfaces:**
- **Consumes:** Task 1 DTO와 스키마, Task 2의 `YOUTUBE_CLIENT`, `isShowable`, Prisma 모델, `PostsService`의 `postInclude`/`toPostDto`
- **config 추가:** `youtubeApiKey`(`YOUTUBE_API_KEY`), `cronAudience`(`CRON_AUDIENCE`), `cronServiceAccount`(`CRON_SERVICE_ACCOUNT`). 모두 없으면 `undefined`.
- **cron 토큰 검증기**
  - `CRON_TOKEN_VERIFIER` 토큰과 인터페이스 `{ verify(idToken: string): Promise<{ email?: string; emailVerified: boolean }> }`
  - 기본 구현은 `OAuth2Client.verifyIdToken({ idToken, audience: config.cronAudience })`를 쓴다.
  - `CronGuard`는 `Authorization: Bearer <token>`을 검증한다. 실패하거나 설정이 없으면 `notFound()`를 던진다.
- **`TrendingService`**
  - `refresh(now = new Date())`: `Promise<Record<TrendingSource, 'ok' | 'failed'>>`
    - 출처별로 독립적으로 try/catch한다.
    - `isShowable`로 거른 뒤 순위대로 upsert하고, `lastSeenAt = now`로 기록한다.
    - 그 다음 `lastSeenAt < now - 7일`인 행을 삭제한다.
  - `list(source, isAdmin)`
    - 해당 출처의 `max(lastSeenAt)`과 같은 행만 순위순으로 돌려준다.
    - 숨긴 영상은 일반 사용자에게는 빼고, ADMIN에게는 `hidden: true`로 포함한다.
    - `refreshedAt`은 그 `max` 값이다.
  - `posts(viewerId?)`: Global Constraints의 SFE 밈 목록 규칙을 따르고 `PostDto[]`를 돌려준다.
  - `hide(id)` / `unhide(id)`: 숨김 목록에 upsert하거나 삭제한다.
- **라우트** (`/api/v1/trending/...`)

  | 라우트 | 가드·적용 | 응답 |
  |---|---|---|
  | `GET videos?source` | `OptionalJwtGuard` | 200 |
  | `GET posts` | `OptionalJwtGuard` | 200 |
  | `POST refresh` | `CronGuard`, `@SkipThrottle()`, `@HttpCode(200)` | 출처별 결과 |
  | `PUT videos/:id/hidden` | `JwtGuard` + ADMIN 확인(아니면 `forbidden()`), `@WriteThrottle()` | 204 |
  | `DELETE videos/:id/hidden` | 위와 같음 | 204 |

- **모듈:** `YOUTUBE_CLIENT → YoutubeDataApiClient`, `CRON_TOKEN_VERIFIER → 기본 구현`을 등록한다.

- [ ] **Step 1: 실패하는 e2e 작성** (`trending.e2e-spec.ts`)
  - **테스트 준비**
    - 가짜 `YoutubeClient`를 쓴다. 출처별로 영상 배열을 돌려주거나 throw하도록 바꿀 수 있다.
    - 가짜 검증기는 토큰 `'good'`이면 `{email:'sched@x', emailVerified:true}`, `'other'`면 `{email:'evil@x', emailVerified:true}`를 돌려주고, 그 외에는 throw한다.
    - 환경 변수: `YOUTUBE_API_KEY=k`, `CRON_AUDIENCE=aud`, `CRON_SERVICE_ACCOUNT=sched@x`
  - **테스트 목록**
    - 토큰이 없거나, `'bad'`, `'other'`, 일반 사용자 JWT면 404를 주고 YouTube 호출 수는 0이다. **(Review Focus 4)**
    - `'good'`이면 200과 `{MEME:'ok',POPULAR:'ok'}`를 주고, `GET videos?source=POPULAR`가 순위순으로 나온다.
    - 연령 제한, 외부 재생 불가, KR 차단 영상은 목록에 없다. **(Review Focus 3)**
    - 두 번째 수집에서 POPULAR가 throw하면 `{POPULAR:'failed'}`를 주고, POPULAR 목록은 이전 그대로, MEME 목록은 새 결과다. **(Review Focus 1)**
    - 두 번째 수집에 없는 영상은 목록에서 빠진다(최근 수집분만).
    - ADMIN이 숨기면 일반 목록에서 빠지고, ADMIN 목록에는 `hidden:true`로 나온다. 다시 수집돼도 숨김이고, 같은 ID가 다른 출처에 나와도 숨김이다. 숨김 해제하면 다시 나온다. **(Review Focus 2)**
    - 일반 사용자가 숨기기를 시도하면 403이다.
    - `refresh(now)`를 8일 뒤 시각으로 호출하면 이전 행은 삭제되고 숨김 목록은 남는다. **(Review Focus 5)** 서비스를 직접 호출하거나, 시각을 주입할 수 있게 해서 검증한다.
    - `GET posts`
      - 유튜브 링크가 있는 최근 글이 좋아요 순으로 나온다.
      - 링크 없는 글, 8일 지난 글, 삭제된 글은 제외된다.
      - 최대 20개다.
    - `YOUTUBE_API_KEY`가 없으면 `POST refresh`는 `'good'` 토큰이어도 404다.
- [ ] **Step 2:** `pnpm --filter api test -- trending` 실행 → 기대 결과: FAIL
- [ ] **Step 3: 구현** (위 Interfaces 그대로)
- [ ] **Step 4:** `pnpm --filter api test` 실행 → 기대 결과: 전체 PASS
- [ ] **Step 5: 커밋** `feat(api): trending endpoints (refresh via scheduler OIDC, list, admin hide)`

### Task 4: 웹 트렌드 탭

**Files:**
- Create:
  - `apps/web/src/app/trending/page.tsx`
  - `apps/web/src/components/TrendingView.tsx`
  - `apps/web/src/components/TrendingVideoCard.tsx`
  - `apps/web/src/components/TrendingVideoCard.test.tsx`
  - `apps/web/src/components/TrendingView.test.tsx`
- Modify:
  - `apps/web/src/components/BottomNav.tsx`
  - `apps/web/src/components/icons.tsx` (`TrendIcon` 추가)
  - `apps/web/src/lib/format.ts`, `apps/web/src/lib/format.test.ts` (`formatCount` 추가)

**Interfaces:**
- **Consumes:** Task 1 클라이언트와 DTO, 기존 `YoutubeEmbed`, `PostCard`·`Feed`, `usePostActions`, `useAuth`
- **`formatCount(n: number): string`**
  - `999` → `'999'`, `1234` → `'1,234'`, `12_000` → `'1.2만'`, `120_000` → `'12만'`, `1_500_000` → `'150만'`, `230_000_000` → `'2.3억'`
- **`TrendingVideoCard({ video, isAdmin, onHide, onUnhide })`**
  - 처음에는 썸네일 버튼(`aria-label="<제목> 재생"`), 제목, 채널, `조회수 <formatCount>회 · <formatRelative>`를 보여준다.
  - 버튼을 누르면 `YoutubeEmbed`로 바뀐다.
  - ADMIN이면 숨기기/숨김 해제 버튼을 보여준다.
- **`TrendingView({ initial })`** (`initial`은 서버에서 그린 MEME 목록과 SFE 밈 목록)
  - 하위 탭은 `밈`(기본)과 `인기`이고, `role="tab"`을 쓴다. 인기 목록은 탭을 눌렀을 때 불러온다.
  - 영상 목록이 비면 `아직 모은 영상이 없어요`를 보여준다.
  - "SFE에서 뜨는 밈" 영역은 기존 글 카드를 재사용한다. 비면 `유튜브 링크를 넣어 밈을 공유해 보세요`와 `/write` 링크를 보여준다.
  - 하단에 `YouTube 제공 · YouTube 서비스 약관` 링크를 넣는다.
- **`/trending/page.tsx`**: 서버에서 `serverApi.getTrendingVideos('MEME')`와 `getTrendingPosts()`를 불러온다. 실패하면 브라우저에서 다시 불러온다(홈 화면과 같은 패턴).
- **하단 메뉴:** `{ href: '/trending', label: '트렌드', Icon: TrendIcon }`를 두 번째 자리에 넣는다.

- [ ] **Step 1: 실패하는 테스트 작성**
  - `formatCount`의 위 6개 사례
  - 카드
    - 처음에는 iframe이 없다.
    - "… 재생" 버튼을 누르면 `youtube-nocookie.com/embed/<id>` iframe이 생긴다.
    - 일반 사용자에게는 "숨기기" 버튼이 없고, ADMIN이면 있으며 누르면 `onHide(id)`가 불린다.
  - 뷰
    - 기본 선택 탭이 `밈`이다.
    - 영상 목록이 비면 빈 상태 문구가 나온다.
    - YouTube 약관 링크가 있다.
  - 하단 메뉴
    - 두 번째 항목이 `트렌드`이고 `/trending`을 가리킨다.
- [ ] **Step 2:** `pnpm --filter web test` 실행 → 기대 결과: FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4:** `pnpm --filter web test && pnpm --filter web lint && pnpm --filter web typecheck && pnpm --filter web build` 실행 → 기대 결과: PASS, `/trending` 라우트 포함
- [ ] **Step 5: 커밋** `feat(web): trending tab`

### Task 5: 법률 문서 고지

**Files:**
- Modify: `apps/web/src/app/privacy/page.tsx`, `apps/web/src/app/terms/page.tsx`, `apps/web/src/components/LegalDoc.tsx`, `apps/web/src/app/legal.test.tsx`

- [ ] **Step 1: 실패하는 테스트 작성** (`legal.test.tsx`)
  - 방침
    - `YouTube API 서비스`라는 문구가 있다.
    - `https://policies.google.com/privacy` 링크가 있다.
  - 약관
    - `YouTube` 문구가 있다.
    - `https://www.youtube.com/t/terms` 링크가 있다.
- [ ] **Step 2:** `pnpm --filter web test -- legal` 실행 → 기대 결과: FAIL
- [ ] **Step 3: 구현**
  - 방침
    - 5번 "처리 위탁 및 국외 이전" 아래에 "외부 서비스: YouTube" 항목을 추가한다. 트렌드 탭이 YouTube API 서비스를 쓴다는 것, 영상을 재생하면 YouTube(Google)가 정보를 처리할 수 있다는 것, Google 개인정보처리방침 링크를 넣는다.
  - 약관
    - 5번 "게시물" 뒤에 "트렌드 영상" 항목을 추가한다. YouTube 콘텐츠이고 YouTube 서비스 약관이 적용된다는 것과 링크를 넣는다.
  - `LEGAL_EFFECTIVE_DATE`를 병합 예정일로 바꾼다.
- [ ] **Step 4:** 실행 → 기대 결과: PASS
- [ ] **Step 5: 커밋** `docs(web): YouTube API notices in privacy policy and terms`

### Task 6: 인프라 (Terraform)

**Files:**
- Modify: `infra/terraform/main.tf`, `infra/terraform/outputs.tf`, `infra/terraform/README.md`

**Interfaces:**
- **켤 API:** `locals.services`에 `cloudscheduler.googleapis.com`과 `youtube.googleapis.com`을 추가한다.
- **비밀값:** `locals.secrets`에 `youtube-api-key`를 추가한다. 런타임 서비스 계정의 접근 권한은 기존 `for_each`로 자동 적용된다.
- **Cloud Run 환경 변수**
  - `YOUTUBE_API_KEY`: 비밀값 참조(`secret_key_ref`, `youtube-api-key`, `latest`)
  - `CRON_AUDIENCE`: `"${service uri}/api/v1/trending/refresh"` 대신 고정 문자열 `"sfe-trending-refresh"`를 쓴다. 서비스 자기 참조 순환을 피하기 위해서이고, 스케줄러의 `audience`도 같은 값으로 맞춘다.
  - `CRON_SERVICE_ACCOUNT`: 스케줄러 서비스 계정 이메일
- **새 리소스**
  - `google_service_account.scheduler` (`sfe-scheduler`)
  - `google_cloud_scheduler_job.trending_refresh`
    - 리전: `var.region`
    - 일정: `0 */3 * * *`, 시간대: `Asia/Seoul`
    - HTTP 대상: `POST ${google_cloud_run_v2_service.api.uri}/api/v1/trending/refresh`
    - `oidc_token { service_account_email = scheduler SA, audience = "sfe-trending-refresh" }`
    - 실패 시 재시도: 1회
- **README "트렌드 수집 켜기" 절차 (이 순서 그대로)**
  1. 콘솔에서 YouTube Data API v3를 사용 설정하고 API 키를 만든다. 키 사용은 YouTube Data API v3로 제한한다.
  2. `terraform apply -target=google_secret_manager_secret.s`
  3. 키 값을 넣는다: `printf '%s' '<키>' | gcloud secrets versions add youtube-api-key --project "$PROJECT" --data-file=-`
  4. `terraform apply`
  5. 코드를 병합한다.
  6. 바로 한 번 수집한다: `gcloud scheduler jobs run sfe-trending-refresh --location asia-southeast1`

- [ ] **Step 1:** `terraform fmt -check && terraform init -backend=false && terraform validate` 실행 → 기대 결과: 변경 전 기준 Success
- [ ] **Step 2:** 위 리소스와 환경 변수를 추가한다.
- [ ] **Step 3:** 같은 명령 실행 → 기대 결과: Success. `terraform plan` 결과에서 계획된 변경이 추가 4개, 변경 1개(Cloud Run)인지 확인한다. API 켜기 2개가 따로 늘어날 수 있다.
- [ ] **Step 4: 커밋** `infra: Cloud Scheduler trending refresh, YouTube API key secret`

### Task 7: 운영 반영 (대표와 함께, 위 README 순서)

- [ ] 대표가 YouTube API 키를 발급한다. 키는 화면에 노출하지 않고, 파일로 받아서 비밀값에 넣은 뒤 파일은 지운다.
- [ ] README 2~4단계를 진행한다.
- [ ] 전체 PR을 병합하고 배포가 성공하는지 확인한다.
- [ ] `gcloud scheduler jobs run`을 실행한다. 기대 결과: `GET /api/v1/trending/videos?source=MEME`와 `?source=POPULAR` 둘 다 `items`가 1개 이상이다.
- [ ] 첫 수집이 성공하면 Cloud Run 요청 로그에서 `X-Forwarded-For` 한 건을 확인한다. 이전 배포 리뷰에서 남겨둔 확인 항목이다.
- [ ] `https://sfe-hazel.vercel.app/trending`에서 밈과 인기 목록이 나오는지, 재생되는지, 운영진 숨기기가 되는지 확인한다.
