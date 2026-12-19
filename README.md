# SFE

돈이 없어도 누구나 공부와 진로 설계에 접근할 수 있도록 만드는 무료 교육 정보 커뮤니티.

- [프로젝트 비전](docs/VISION.md)
- [MVP 기획 (진행 중)](docs/MVP.md)
- [MVP 개발 설계](docs/superpowers/specs/2026-12-19-mvp-web-api-design.md)

## 구조

```
apps/
  web/      Next.js 웹 (http://localhost:3000)
  api/      NestJS + Prisma REST API (http://localhost:4000/api/v1)
  mobile/   (다음 단계) Expo 앱 — 같은 API와 packages/shared 사용
packages/
  shared/   요청·응답 스키마(zod), 타입, API 클라이언트
infra/      로컬 PostgreSQL (docker compose)
```

## 로컬 실행

필요한 것: Node 22+, pnpm 9, Docker

```bash
pnpm install
pnpm db:up                                  # PostgreSQL 실행 (sfe, sfe_test DB)
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
pnpm --filter api db:migrate                # DB 테이블 생성
pnpm --filter api db:seed                   # 샘플 카드 25개 + 운영진/선배 계정
pnpm dev                                    # web + api 동시 실행
```

브라우저에서 http://localhost:3000 을 열면 된다. 로그인은 개발용 간편 로그인(아이디만 입력)이며,
`sfe_official` 로 들어가면 운영진 계정이다. 카카오/구글 로그인은 배포 단계에서 연결한다.

## 검사

```bash
pnpm turbo run lint typecheck test build    # CI와 동일
```

API 테스트는 `sfe_test` DB를 사용하고 매 테스트마다 비운다. GitHub에 PR을 올리면
`.github/workflows/ci.yml` 이 같은 검사를 자동으로 돌린다.
