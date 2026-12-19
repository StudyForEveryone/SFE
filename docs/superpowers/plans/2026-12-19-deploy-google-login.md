# Deploy + Google Login Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 구글 로그인을 붙이고 SFE를 Vercel + Cloud Run + Neon에 무료로 배포, main 병합 시 자동 배포.

**Architecture:** 웹이 Google Identity Services로 받은 ID 토큰을 API `/auth/google`이 검증. API는 Docker 이미지로 Cloud Run(asia-southeast1), DB는 Neon(싱가포르), 웹은 Vercel(sin1). GCP 리소스는 Terraform, CD는 GitHub Actions + Workload Identity Federation.

**Tech Stack:** google-auth-library, @nestjs/throttler, helmet, Docker(node:22-slim), Terraform(google provider), GitHub Actions, Vercel, Neon.

**Spec:** `docs/superpowers/specs/2026-12-19-deploy-google-login-design.md`

## Global Constraints

- 이메일·프로필 사진 저장 금지. providerId = 구글 `sub`.
- handle 규칙 `^[a-zA-Z0-9_]{3,20}$` 유지, displayName ≤ 30자.
- 비밀값은 저장소·Terraform state에 남기지 않는다 (Secret Manager 값은 gcloud로 추가).
- Cloud Run: asia-southeast1, min 0, max 2, 512Mi, 공개.
- 운영에서 dev-login 꺼짐(ENABLE_DEV_LOGIN 미설정), `/auth/google`은 GOOGLE_CLIENT_ID 없으면 404.
- 레이트 리밋: 기본 IP당 60초 120회, 쓰기·로그인 60초 20회 (env로 조정 가능, 테스트는 크게).

## Review Focus

1. 같은 구글 계정 동시 첫 로그인 → 사용자 1명만 생성 (upsert, handle 충돌 재시도) → Task 1 테스트.
2. 이메일 앞부분이 전부 한글/특수문자 → 유효 handle 생성 → Task 1 단위 테스트.
3. Cloud Run 뒤 실제 클라이언트 IP로 레이트 리밋 (trust proxy) → Task 2 테스트(X-Forwarded-For 별 독립 카운트).
4. 이미지가 비루트로 실행되고 PORT env를 따른다 → Task 4 검증.
5. CD가 마이그레이션 실패 시 배포하지 않는다 → Task 6 job 순서.

---

### Task 1: API 구글 로그인

**Files:** Create `apps/api/src/auth/providers/google.provider.ts`, `apps/api/src/auth/handle.ts`, `apps/api/src/auth/handle.spec.ts`, `apps/api/test/google-auth.e2e-spec.ts`, `apps/api/prisma/admin-grant.ts`. Modify `auth.controller.ts`, `auth.module.ts`, `auth.service.ts`, `config.ts`, `packages/shared/src/schemas/auth.ts`, `packages/shared/src/client.ts`, `apps/api/package.json`.

**Interfaces:**
- shared: `GoogleLoginInput { idToken: string }`, client `googleLogin(idToken): Promise<AuthResult>`.
- `GOOGLE_ID_TOKEN_VERIFIER` 토큰으로 주입되는 `GoogleIdTokenVerifier { verify(idToken: string): Promise<{ sub: string; email?: string; emailVerified: boolean; name?: string }> }` (기본 구현은 google-auth-library, 테스트는 가짜로 override).
- `handleBase(emailOrName: string): string` — 정제된 3~20자 후보. `AuthService.loginWith`는 handle 중복(P2002 on handle) 시 `handleBase + 숫자` 재시도.
- `POST /auth/google` → 201 AuthResult. 스크립트 `admin:grant`.

- [ ] Step 1: 실패 테스트 — handle.spec: `minji.kim@gmail.com`→`minji_kim`? (점→_ ), `김민지@x`→`user`로 시작 3자 이상, 25자 로컬파트→20자; e2e: 신규 가입 201(handle·displayName), 같은 sub 재로그인 동일 userId, 같은 handle 후보 두 계정 → 두 번째는 숫자 접미, emailVerified=false 401, 검증기 throw 401, GOOGLE_CLIENT_ID 미설정 404, 동시 첫 로그인 5회 → User 1명.
- [ ] Step 2: FAIL 확인. Step 3: 구현. Step 4: PASS + 전체 api 테스트. Commit.

### Task 2: 공개 서버 하드닝 + health

**Files:** Modify `apps/api/src/app.module.ts`, `app.setup.ts`, `main.ts`, `config.ts`, posts/comments/auth 컨트롤러(쓰기 제한 데코레이터). Create `src/health.controller.ts`, `test/hardening.e2e-spec.ts`.

- [ ] Step 1: 실패 테스트 — GET /health 200 `{status:'ok'}`; helmet 헤더(`x-content-type-options: nosniff`); 쓰기 한도(테스트에서 env `THROTTLE_WRITE_LIMIT=3`)로 4번째 POST /posts 429 `{error:{code:'TOO_MANY_REQUESTS'}}`; 다른 X-Forwarded-For는 별도 카운트; 101kb body 413.
- [ ] Step 2–4: FAIL → 구현 → PASS. Commit.

### Task 3: 웹 구글 로그인 버튼

**Files:** Create `apps/web/src/components/GoogleButton.tsx`, `apps/web/src/app/login/LoginForm.test.tsx`. Modify `LoginForm.tsx`, `lib/auth.tsx`(loginWithGoogle), `lib/config.ts`, `.env.example`.

- [ ] Step 1: 실패 테스트 — client id 있으면 "구글로 시작하기" 컨테이너 렌더, 없으면 "준비 중"; dev 폼은 `NEXT_PUBLIC_ENABLE_DEV_LOGIN=true`일 때만.
- [ ] Step 2–4. 카카오 버튼 제거. Commit.

### Task 4: Docker 이미지

**Files:** Create `apps/api/Dockerfile`, `.dockerignore`. Modify `apps/api/prisma/schema.prisma`(binaryTargets).

- [ ] Step 1: `docker build -f apps/api/Dockerfile -t sfe-api .` 성공.
- [ ] Step 2: `docker run -e PORT=8080 -e DATABASE_URL=...host.docker.internal... -e JWT_SECRET=x -p 8080:8080 sfe-api` → `/api/v1/health` 200, `/api/v1/posts` 200, `whoami` ≠ root. Commit.

### Task 5: Terraform

**Files:** Create `infra/terraform/{versions.tf,variables.tf,main.tf,outputs.tf,terraform.tfvars.example,README.md}`. Modify `.gitignore`.

- [ ] Step 1: `terraform fmt -check && terraform init -backend=false && terraform validate` → Success. Commit.

### Task 6: CD 워크플로

**Files:** Create `.github/workflows/deploy.yml`, `apps/web/vercel.json`. Modify `.github/workflows/ci.yml`(workflow_call 추가).

- [ ] Step 1: YAML 파싱 검증(python yaml) + `actionlint` 가능하면. Commit.

### Task 7: 프로비저닝 + 첫 배포 (사용자와 함께)

- [ ] gcloud·terraform 사용자 폴더 설치 → 사용자 GCP 가입/프로젝트/카드/spend cap → `gcloud auth login` → `terraform apply` → Secret 값 추가 → Neon 프로젝트 → GitHub vars/secrets → OAuth 클라이언트 → Vercel import/env → main 병합으로 첫 배포 → 운영 시드 → 사용자 구글 로그인 → `admin:grant` → 공개 주소에서 흐름 확인.
