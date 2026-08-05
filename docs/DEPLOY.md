# LitFlow 部署指引

## 一、本地 / 单机（Docker Compose）

### 前置
- 安装 Docker Desktop（macOS：`brew install --cask docker`，首次启动完成初始化）。
- 准备 Auth0 / Cognito 租户，拿到 issuer / audience / JWKS URI。

### 步骤
```bash
# 1. 配置环境变量
cp .env.example .env
#   编辑 .env：设强密码、填 AUTH_* 三项

# 2. 构建并启动（db + api + web）
docker compose up -d --build

# 3. 首次部署：写入原型数据（6 法域 / 74 节点 / 99 期限）
docker compose exec api sh -c "cd /repo && pnpm exec prisma db seed"

# 4. 验证
curl http://localhost:3000/api/v1/health     # → {"data":{"status":"ok",...}}
open http://localhost:8080                    # 核查前台
```

迁移（`prisma migrate deploy`）在 api 容器启动时自动执行；seed 仅首次手动跑一次。

### 服务端口
| 服务 | 容器端口 | 宿主端口 |
|------|----------|----------|
| web (nginx) | 80 | 8080 |
| api (NestJS) | 3000 | 3000 |
| db (PostgreSQL) | 5432 | 不暴露 |

## 二、云部署（容器服务 + 托管 PostgreSQL）

架构（规格 §3）：容器服务（AWS ECS/Fargate 或 Azure Container Apps）+ 托管 PostgreSQL（RDS / Azure DB）。

1. 把 `litflow-api` / `litflow-web` 镜像推到镜像仓库（ECR / ACR）。
2. 托管 PostgreSQL 开启**静态加密**与**自动备份**；`DATABASE_URL` 指向它。
3. 密钥（`DATABASE_URL`、`AUTH_*`）放云密钥管理服务（Secrets Manager / Key Vault），**不入镜像、不入代码库**。
4. api 容器前置 TLS 终止（ALB / App Gateway）；启用 HSTS。
5. 健康检查指向 `GET /api/v1/health`。
6. 数据驻留：选择符合公司合规的云区域。

## 三、环境变量

| 变量 | 用途 | 缺失行为 |
|------|------|----------|
| `DATABASE_URL` | Prisma 连接串 | 启动即失败 |
| `AUTH_ISSUER` / `AUTH_AUDIENCE` / `AUTH_JWKS_URI` | 托管认证 JWT 校验 | **API fail-closed，拒绝所有请求**（设计如此） |
| `PORT` | API 监听端口（默认 3000） | 用默认 |

## 四、安全检查清单（上线前，规格 §10）
- [ ] `.env` 不入库，密钥走密钥管理服务
- [ ] 数据库静态加密 + 自动备份已开
- [ ] 全站 HTTPS + HSTS
- [ ] 托管认证启用 MFA
- [ ] 审计日志不可删改（仅追加）
- [ ] 云区域符合数据驻留要求
