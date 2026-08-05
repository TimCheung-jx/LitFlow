# LitFlow Web — 多阶段构建（context 必须是仓库根，因依赖 @litflow/shared workspace 包）
# 构建：  docker build -f apps/web/Dockerfile -t litflow-web .

# ---- build ----
FROM node:22-slim AS build
RUN corepack enable
WORKDIR /repo

# 先复制清单以最大化依赖缓存
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/web/package.json ./apps/web/
RUN pnpm install --frozen-lockfile

# 复制源码并构建：shared → web
COPY packages/shared ./packages/shared
COPY apps/web ./apps/web
RUN pnpm --filter @litflow/shared build \
 && pnpm --filter @litflow/web build

# ---- runtime ----
FROM nginx:alpine
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 80
