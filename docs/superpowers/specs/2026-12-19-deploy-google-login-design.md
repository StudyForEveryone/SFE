# SFE 배포 + 구글 로그인 설계

> 이전 단계: [MVP 웹+API 설계](2026-12-19-mvp-web-api-design.md). 이 문서는 무료 클라우드 배포, 구글 로그인, CD를 다룬다.

## 1. 의도

로컬에서만 돌던 MVP를 **누구나 접속해 구글로 가입하고 글을 쓸 수 있는 공개 사이트**로 만든다. 비용은 0원을 목표로 하고, 실수로라도 큰 비용이 나가지 않게 막는다. `main`에 병합되면 자동으로 배포된다.

## 2. 목표 / 비목표 / 반목표

**목표**
- 웹(Vercel) + API(Google Cloud Run) + DB(Neon)로 공개 배포.
- 구글 로그인으로 가입·로그인. 이메일은 저장하지 않는다.
- GitHub Actions CD: main 병합 → 테스트 → 이미지 빌드 → DB 마이그레이션 → Cloud Run 배포. 웹은 Vercel Git 연동으로 자동 배포.
- GCP 리소스는 Terraform으로 코드화 (`infra/terraform`).
- 비용 안전장치: Cloud Run 최대 인스턴스 2, $1 spend cap(초과 시 Cloud Run 자동 일시정지), 예산 알림.
- 공개 서버 기본 보안: 레이트 리밋, 보안 헤더, 운영 환경 dev-login 꺼짐.
- 운영 DB에 시드 카드(cold start 방지), 대표 계정 ADMIN 지정 스크립트.

**비목표**
- 커스텀 도메인, 카카오 로그인, 프리뷰 환경(PR별 배포), 모니터링 대시보드, Expo 앱.

**반목표**
- 무료 한도를 넘어 요금이 계속 청구되는 구성.
- 비밀값(DB URL, JWT 키, 서비스 계정 키)이 저장소에 커밋되거나 장기 키 파일로 GitHub에 저장되는 구성.
- 운영 환경에서 dev-login이 열리는 것.

## 3. 제약

- 사용자는 카드 등록에 동의(GCP만). Vercel·Neon은 카드 없이.
- 계정 가입·카드·OAuth 클라이언트·spend cap은 사용자가 콘솔에서 직접(가이드 제공). 나머지는 CLI/코드.
- 로컬 Mac은 arm64 → 이미지는 CI(amd64)에서 빌드.
- Neon Asia 리전은 싱가포르(`aws-ap-southeast-1`)뿐 → Cloud Run `asia-southeast1`, Vercel 함수 `sin1`로 DB 근처에 둔다. 한국 사용자 왕복 지연 ~70ms는 감수.

## 4. 접근법

| 결정 | 검토한 안 | 선택 |
|---|---|---|
| API 호스팅 | Cloud Run(카드, 빠름) / Render 무료(카드 X, 15분 후 잠듦·깨는 데 ~1분) / AWS 무료 플랜(6개월 후 계정 종료) | **Cloud Run + $1 spend cap** (사용자 선택) |
| 로그인 | 카카오 / 구글 | **구글** (사용자 선택) |
| 구글 로그인 방식 | (a) 웹이 Google Identity Services로 ID 토큰을 받아 API에 전달, API가 검증 / (b) API가 OAuth 코드 플로우(리다이렉트·콜백·client secret) | **(a)** — 기존 `AuthProvider` 구조에 맞고, 모바일도 같은 엔드포인트 사용, 비밀키 불필요 |
| CI→GCP 인증 | 서비스 계정 키 JSON을 GitHub Secret에 / Workload Identity Federation | **WIF** — 장기 키 없음 |

## 5. 구글 로그인 상세

- 웹: Google Identity Services 스크립트(`accounts.google.com/gsi/client`)로 "구글로 시작하기" 버튼 렌더 → 콜백으로 받은 `credential`(ID 토큰)을 `POST /api/v1/auth/google { idToken }`으로 전송.
- API: `google-auth-library`의 `OAuth2Client.verifyIdToken({ idToken, audience: GOOGLE_CLIENT_ID })`. `email_verified` 필수. `sub` → providerId.
- 신규 사용자: handle = 이메일 앞부분에서 `[a-zA-Z0-9_]` 외 제거, 3~20자로 자르고 부족하면 `user` 접두, 중복 시 숫자 접미(최대 몇 번 시도 후 랜덤 4자리). displayName = 구글 `name`(없으면 handle, 최대 30자). **이메일·사진 저장 안 함.**
- `GOOGLE_CLIENT_ID`가 없으면 `/auth/google`은 404(로컬에서 dev-login만 쓰는 경우).
- 웹 로그인 화면: `NEXT_PUBLIC_GOOGLE_CLIENT_ID`가 있으면 구글 버튼, dev-login 폼은 `NEXT_PUBLIC_ENABLE_DEV_LOGIN=true`일 때만 표시.
- 대표 계정 ADMIN: `pnpm --filter api admin:grant <handle>` 스크립트(DATABASE_URL 대상).

## 6. 인프라

```
브라우저 ─▶ Vercel (Next.js, 함수 sin1) ─SSR fetch─┐
   │                                              ▼
   └──────────── XHR ─────────────▶ Cloud Run "sfe-api" (asia-southeast1, min 0 / max 2)
                                         │  secrets: DATABASE_URL, JWT_SECRET (Secret Manager)
                                         ▼
                                   Neon Postgres (aws-ap-southeast-1, pooled URL)
```

**Terraform (`infra/terraform`)** — 사용자가 만든 GCP 프로젝트에 적용:
- API 활성화: run, artifactregistry, secretmanager, iamcredentials, sts, cloudresourcemanager.
- Artifact Registry Docker 저장소 `sfe` (asia-southeast1), 오래된 이미지 정리 정책(최근 5개 유지, 무료 0.5GB 안).
- Secret Manager: `database-url`, `jwt-secret` (값은 Terraform 밖에서 `gcloud secrets versions add`로 넣어 state에 남지 않게).
- 런타임 서비스 계정 `sfe-api-runtime` (secretAccessor).
- 배포 서비스 계정 `sfe-deployer` (run.admin, artifactregistry.writer, iam.serviceAccountUser on runtime SA) + WIF 풀/프로바이더(GitHub OIDC, `assertion.repository == "StudyForEveryone/SFE"`로 제한).
- Cloud Run 서비스 `sfe-api`: 공개(allUsers invoker), min 0 / max 2, 512Mi, CPU 1, 요청 시에만 CPU, 동시성 80. env: NODE_ENV=production, CORS_ORIGIN, GOOGLE_CLIENT_ID, secrets 2개. 이미지는 CD가 갱신 → Terraform은 `image` 변경 무시(`lifecycle.ignore_changes`).
- state: 로컬 파일(`infra/terraform/terraform.tfstate`, gitignore). 1인 운영 MVP라 원격 state는 비용·복잡도 대비 이점 적음 — 비고에 기록.
- spend cap·예산 알림: 콘솔에서 사용자 설정(Terraform 미지원/결제 권한 필요) — 가이드 제공.

**Neon**: 무료 프로젝트 1개, 싱가포르. 런타임은 pooled URL(`-pooler`), 마이그레이션은 direct URL → GitHub Secret `NEON_DIRECT_URL`.

**Vercel**: GitHub 저장소 import, Root Directory `apps/web`, 프레임워크 Next.js, 함수 리전 `sin1`(`vercel.json`). env: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `API_URL`.

## 7. 컨테이너

- `apps/api/Dockerfile`: multi-stage, `node:22-slim`. pnpm으로 workspace 설치 → shared·api 빌드 → `pnpm deploy --filter api --prod`로 실행 의존성만 추출 → prisma generate(`binaryTargets = ["native", "debian-openssl-3.0.x"]`). 비루트 사용자, `PORT` env(기본 8080) 존중.
- 루트 `.dockerignore`.

## 8. 공개 서버 보안

- `@nestjs/throttler`: 전역 IP당 1분 120회, 쓰기(글·댓글 작성, 로그인) 1분 20회. Cloud Run 뒤라 `trust proxy` 설정으로 실제 IP 사용.
- `helmet` 보안 헤더. JSON body 크기 제한 100kb.
- `GET /api/v1/health` (DB 미접속, 배포 확인용).
- 운영에서 `ENABLE_DEV_LOGIN` 미설정 → dev-login 404 (이미 구현).

## 9. CD (`.github/workflows/deploy.yml`)

- 트리거: `main` push, `workflow_dispatch`.
- job `test`: 기존 CI와 동일(재사용 workflow로 ci.yml 호출).
- job `deploy` (needs test): checkout → `google-github-actions/auth`(WIF) → docker buildx(amd64) → Artifact Registry push(`:sha`) → `pnpm --filter api prisma:migrate:deploy` (DATABASE_URL=`NEON_DIRECT_URL`) → `gcloud run deploy sfe-api --image ...:sha` → `/health` 200 확인.
- GitHub 변수/시크릿: vars `GCP_PROJECT_ID`, `GCP_REGION`, `WIF_PROVIDER`, `DEPLOYER_SA`; secret `NEON_DIRECT_URL`.
- 동시 배포 방지: `concurrency: deploy-production`.

## 10. 테스트·검증

- API e2e: `/auth/google`은 실제 구글 대신 테스트용 검증기(DI로 교체)로 — 신규 가입, 재로그인 동일 사용자, handle 정제·중복 처리, email 미인증 거부, 잘못된 토큰 401, client id 미설정 시 404. throttler: 한도 초과 429. health 200.
- handle 생성 함수 단위 테스트.
- 웹: 로그인 화면이 env에 따라 구글 버튼/dev 폼을 보여주는지.
- 배포 후: `/health`, 피드 SSR, 실제 구글 로그인 → 글쓰기 수동 확인(사용자와 함께).

## 11. 사용자가 직접 할 일 (가이드 제공)

1. GCP 가입 + 결제 계정(카드) + 프로젝트 생성, `gcloud auth login` / `gcloud auth application-default login`.
2. spend cap $1 + 예산 알림.
3. OAuth 동의 화면(외부, 테스트→게시) + 웹 클라이언트 ID 생성(승인된 JS 출처: Vercel 주소, `http://localhost:3000`).
4. Neon 가입 + 프로젝트(싱가포르) → 연결 문자열 2개 전달(또는 직접 Secret 등록).
5. Vercel 가입(GitHub) + 저장소 import.

## 12. 빌더 재량 / 내 판단

- Terraform state 로컬 보관(gitignore). 협업 시작 시 GCS 원격 state로 이전.
- 운영 시드는 1회 수동 실행(CD에 넣지 않음 — 재실행 시 시드 계정 데이터 재생성되므로).
- Vercel 프리뷰 배포는 기본값으로 켜져 있지만 API CORS는 운영 주소만 허용 → 프리뷰에서 API 호출은 실패(비목표).
- 비용: Cloud Run·Artifact Registry·Secret Manager 무료 한도 내, Neon·Vercel 무료.
