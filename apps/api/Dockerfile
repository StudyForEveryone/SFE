# syntax=docker/dockerfile:1
# 빌드: 저장소 루트에서  docker build -f apps/api/Dockerfile -t sfe-api .

FROM node:22-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@9.15.9
WORKDIR /app

FROM base AS build
# 의존성 먼저 (소스가 바뀌어도 캐시 재사용)
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter "api..."
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @sfe/shared build \
  && pnpm --filter api exec prisma generate \
  && pnpm --filter api build
# 실행에 필요한 의존성만 추출 후, 그 안에 Prisma 클라이언트 생성
RUN pnpm --filter api deploy --prod /prod/api \
  && cd /prod/api && /app/apps/api/node_modules/.bin/prisma generate --schema prisma/schema.prisma

FROM node:22-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production PORT=8080
WORKDIR /app
COPY --from=build --chown=node:node /prod/api ./
COPY --from=build --chown=node:node /app/apps/api/dist ./dist
USER node
EXPOSE 8080
CMD ["node", "dist/main.js"]
