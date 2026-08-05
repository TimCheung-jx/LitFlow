# LitFlow API — 多阶段构建（context 必须是仓库根，因依赖 @litflow/shared workspace 包）
# 构建：  docker build -f apps/api/Dockerfile -t litflow-api .

# ---- build ----
FROM node:22-slim AS build
RUN corepack enable
WORKDIR /repo

# 先复制清单以最大化依赖缓存
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/
RUN pnpm install --frozen-lockfile

# 复制源码并构建：shared → prisma client → api
COPY prisma ./prisma
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api
RUN pnpm --filter @litflow/shared build \
 && pnpm exec prisma generate \
 && pnpm --filter @litflow/api build

# ---- runtime ----
FROM node:22-slim AS runtime
RUN corepack enable
WORKDIR /repo
ENV NODE_ENV=production

# 复制整个已构建的 workspace（含 node_modules、prisma client、dist）
# 中等规模下以简单可靠优先；后续可用 pnpm deploy 裁剪体积
COPY --from=build /repo ./

WORKDIR /repo/apps/api
EXPOSE 3000

# 启动前先应用迁移（prisma migrate deploy），再起服务
CMD ["sh", "-c", "cd /repo && pnpm exec prisma migrate deploy && node apps/api/dist/main.js"]
