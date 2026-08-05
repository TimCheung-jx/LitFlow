# LitFlow 跨国诉讼程序核查工作台 — 技术架构与开发规格

> **文档性质**：工程规格说明书，供开发团队与 Claude Code 据以实现。
> **目标**：将现有单文件 HTML 原型（`litflow-prototype.html`）升级为多人协同、内容可在线维护、带版本管理与权限控制的内部 Web 系统。
> **读者**：Claude Code（主要执行者）、公司内部/外部开发团队。
> **版本**：v1.0　**日期**：2026-06

---

## 0. 给 Claude Code 的快速指引（先读这节）

你将基于一个已验证的前端原型，构建一个全栈 Web 应用。请遵循以下原则：

1. **原型是权威数据规格，不是要丢弃的代码。** 现有 `litflow-prototype.html` 内含 6 个法域、74 个流程节点、99 个法定期限的真实法律内容，以及一套已通过测试的"算期引擎"。这些**数据结构和业务逻辑必须原样迁移**，不要重新设计。第 4 节给出了从原型数据到数据库 schema 的精确映射。
2. **分阶段实现，每阶段可独立验证。** 见第 9 节的任务分解。不要试图一次写完整个系统。
3. **算期引擎是核心资产，必须有单元测试。** 它决定"律师是否逾期"这一核查工具的命根子。第 6 节给出完整规格和必须通过的测试用例。
4. **法律内容的准确性 > 功能丰富度。** 这个系统的唯一价值是帮助非当地法务核查外国律师报告。任何会产生"虚假精确感"的设计（如对不确定的期限假装能精确计算）都是有害的。
5. **遇到法律内容层面的不确定，标注 `needs_review`，不要猜。**

---

## 1. 产品背景与核心价值

### 1.1 它解决什么问题
跨国公司总部法务经常聘请各地外部律师处理当地诉讼，但对当地的诉讼流程、传票送达、证据交换等程序性环节不熟悉，**难以判断外国律师报告内容的准确性**——不知道某一步该做什么、该交什么文件、法定期限是哪天、进度是否合理、律师有没有遗漏或拖延。

### 1.2 它怎么解决
输入一个国家/地区，系统生成该法域的**诉讼流程图**（主诉讼流程 + 送达/证据/保全三个嵌套子流程）。点击任一流程节点，右侧面板显示该节点的**八类核查信息**：

| 信息区 | 作用 |
|---|---|
| 所需法律文件清单 | 这一步该交什么 |
| 期限计算 | 法定/惯例期限，输入关键日期后自动推算到期日 |
| 典型耗时 | 该阶段实务通常耗时（判断进度是否合理） |
| 完成标准 | 律师做到什么程度才算合格 |
| 异常信号 | 律师报告里出现什么要警觉 |
| 回问清单 | 可直接拿去质问律师的问题 |
| 法条出处 | 节点级溯源 |
| 总部决策提醒 | 需总部确认/决策的事项 |

辅以**双视角切换**（原告/被告）、**关键期限到期清单**（按紧迫度排序、红黄绿色码）、**全案进度沙盘**（输入关键日期后，对照实务惯例耗时判断进度是否滞后）。

### 1.3 当前覆盖范围
- **6 个法域**：澳大利亚新南威尔士州（NSW）、新加坡（SG）、美国加州（CA）、美国纽约州（NY）、泰国（TH）、越南（VN）。
- 前 4 个为普通法/英文法域，内容已做到条款级溯源；后 2 个为成文法法域，主干可信但标注了"须当地律师核实"（`reliability: caution`）。

---

## 2. 从原型到产品：要新增什么

现有原型把数据、逻辑、界面塞在一个 HTML 文件里，适合演示，但缺少产品化的关键能力。本项目要补齐：

| 能力 | 原型现状 | 产品目标 |
|---|---|---|
| 多用户访问 | 无（本地单文件） | 总部法务 + 各地外部律所登录使用 |
| 内容在线维护 | 无（改代码） | 外部律所在线填报、总部法务审核发布 |
| 内容版本管理 | 无 | 每次修改留痕、可对比、可回滚 |
| 内容工作流 | 无 | 草稿 → 审核 → 发布 三态流转 |
| 权限控制 | 无 | 基于角色 + 法域范围的细粒度权限 |
| 审计日志 | 无 | 谁在何时改了什么，全程留痕 |
| 期限计算 | 前端写死假日表 | 假日表作为可维护数据，按法域/年份管理 |

**不变的部分**：核查工具的交互形态、八大信息区、双视角、沙盘、算期逻辑——这些已验证，直接迁移。

---

## 3. 技术栈与架构决策

> 以下为针对"中等规模 + 云部署 + 外部律所协同 + 法务数据敏感"的推荐。每项附理由。若公司已有标准技术栈，可替换同类组件，但请保持"前后端共享类型定义""内容版本化""审计可追溯"三个特性。

### 3.1 推荐技术栈

| 层 | 选型 | 理由 |
|---|---|---|
| 前端 | **React 18 + TypeScript + Vite** | 原型已是 React 式交互逻辑，迁移成本低；TS 类型可与后端共享 |
| UI | Tailwind CSS（沿用原型设计语言） | 原型已用深色"案卷工作台"风格，design tokens 可直接复用 |
| 后端 | **NestJS（Node.js + TypeScript）** | 与前端同语言，schema/类型跨端共享；模块化、内置 DI、适合中等规模 |
| 数据库 | **PostgreSQL 15+** | 法律内容是"结构化关系 + 灵活节点内容"，用规范表 + JSONB 字段完美适配；版本管理、审计、全文检索都成熟 |
| ORM | **Prisma** | TS 优先、迁移管理清晰、与 NestJS 集成好 |
| 认证 | **托管方案：Auth0 / AWS Cognito / Clerk 任一** | 法务系统不应自建密码存储；托管方案提供 SSO、MFA、审计，降低安全风险 |
| 文件存储 | 云对象存储（S3 等），仅存模板文件/导出件 | 法律内容主体在 DB，不在文件 |
| 部署 | 云容器（AWS ECS/Fargate、或 Azure Container Apps） + 托管 PostgreSQL（RDS/Azure DB） | 中等规模无需 K8s；托管数据库省运维 |

### 3.2 为什么 PostgreSQL + JSONB（关键决策）

法律内容有两种性质：
- **关系型**：法域 → 流程 → 节点 → 期限，层级清晰、需要查询和约束。
- **半结构型**：每个节点的"文件清单/风险点/回问清单"是不定长字符串数组，且原告/被告视角内容不同。

纯关系型建模会产生大量细碎子表（文件项表、风险项表……）使读写复杂；纯文档型（MongoDB）又丢失了版本管理和关系约束。**PostgreSQL 用规范表管层级和期限（需要计算/查询的部分），用 JSONB 字段存节点的文本内容块（panel content）**，是最契合的折中。详见第 4 节 schema。

### 3.3 部署环境补充说明（你尚在云 vs 私有间权衡时可参考）

你选择了云部署。补充一个法务数据的合规提醒，供你与安全团队确认：
- 本系统存储的是**程序性法律知识库 + 用户对案件关键日期的输入**，一般不含案件实体证据或当事人敏感个人数据。敏感度中等。
- 若未来要存具体案件信息，建议：数据库启用静态加密（云托管数据库默认支持）、传输层 TLS、按法域/客户做数据隔离、并确认云区域符合数据驻留要求（如某些司法管辖区要求数据不出境）。
- 若合规要求升级到"数据不出公司"，本架构可平移到私有部署：应用容器化后可部署到内网，PostgreSQL 自建，认证改用内部 LDAP/AD。架构不需重写。

---

## 4. 数据库 Schema（核心）

本节是整个系统的地基。设计目标：① 完整承载原型现有数据；② 支持版本管理、内容工作流、审计；③ 期限可计算部分用规范字段，文本内容用 JSONB。

### 4.1 实体关系总览

```
Jurisdiction (法域)
  └─< Flow (流程: litigation/service/discovery/interim)
        └─< Node (流程节点)
              └─< NodeContentVersion (节点内容版本) ──┐
                    每个版本含:                        │ 工作流: draft→in_review→published
                    - panel content (JSONB, 按视角)    │ 版本: 每次编辑产生新版本
                    - deadlines (规范化, 可计算)        │
                    - duration (典型耗时)              │
Jurisdiction ──< ReckoningConfig (算期配置: 假日表/短期间阈值)
Jurisdiction ──< SandboxConfig (全案进度沙盘配置)
User ──< Role ── JurisdictionAssignment (用户负责哪些法域)
所有写操作 ──> AuditLog
```

### 4.2 Prisma Schema（可直接作为 `schema.prisma` 起点）

```prisma
// ============ 法域 ============
model Jurisdiction {
  id            String   @id @default(cuid())
  code          String   @unique          // "nsw","ca","ny","sg","th","vn"
  name          String                     // "澳大利亚 · 新南威尔士州"
  system        String                     // 法系，如 "普通法（对抗制）"
  court         String                     // 样板法院
  reliability   Reliability @default(full) // full | caution（泰越为 caution）
  note          String   @db.Text          // 法域级说明（含可靠度提示）
  displayOrder  Int      @default(0)
  flows         Flow[]
  reckoning     ReckoningConfig?
  sandbox       SandboxConfig?
  assignments   JurisdictionAssignment[]
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}

enum Reliability { full caution }

// ============ 流程 ============
model Flow {
  id             String   @id @default(cuid())
  jurisdiction   Jurisdiction @relation(fields: [jurisdictionId], references: [id], onDelete: Cascade)
  jurisdictionId String
  code           FlowCode                   // litigation|service|discovery|interim
  label          String                     // "民事诉讼主流程"
  displayOrder   Int      @default(0)
  nodes          Node[]
  @@unique([jurisdictionId, code])
}

enum FlowCode { litigation service discovery interim }

// ============ 节点 ============
model Node {
  id           String   @id @default(cuid())
  flow         Flow     @relation(fields: [flowId], references: [id], onDelete: Cascade)
  flowId       String
  localKey     String                       // 原型里的节点id，如 "n1","ca_n3"，迁移时保留
  phase        String                       // 阶段分组，如 "起诉阶段"
  title        String
  subtitle     String?
  subFlowCode  FlowCode?                     // 若该节点可下钻到子流程，存子流程code
  displayOrder Int      @default(0)
  versions     NodeContentVersion[]
  @@unique([flowId, localKey])
}

// ============ 节点内容版本（工作流 + 版本管理的核心）============
model NodeContentVersion {
  id           String   @id @default(cuid())
  node         Node     @relation(fields: [nodeId], references: [id], onDelete: Cascade)
  nodeId       String
  versionNo    Int                          // 该节点下递增
  status       ContentStatus @default(draft)// draft|in_review|published|archived

  // —— 内容主体：按视角存储 ——
  // 结构: { mode: "shared"|"roles",
  //         shared?: PanelContent,
  //         roles?: { plaintiff: PanelContent, defendant: PanelContent } }
  // PanelContent = { docs:[], risks:[], done:[], flags:[], ask:[], source:[], hq:[] }
  panelContent Json                          // JSONB

  // —— 典型耗时（沙盘与节点展示用）——
  // { lo:Int, hi:Int, unit:"周"|"月", note:String, cum:String }
  duration     Json?

  // 编辑元数据
  authorId     String
  author       User     @relation("authored", fields: [authorId], references: [id])
  reviewerId   String?
  reviewer     User?    @relation("reviewed", fields: [reviewerId], references: [id])
  reviewNote   String?  @db.Text
  publishedAt  DateTime?
  createdAt    DateTime @default(now())

  deadlines    Deadline[]                    // 规范化的期限（见下）
  @@unique([nodeId, versionNo])
  @@index([nodeId, status])
}

enum ContentStatus { draft in_review published archived }

// ============ 期限（规范化，因为要参与计算）============
model Deadline {
  id            String   @id @default(cuid())
  version       NodeContentVersion @relation(fields: [versionId], references: [id], onDelete: Cascade)
  versionId     String
  role          DeadlineRole @default(shared) // shared|plaintiff|defendant（对应内容视角）
  label         String                        // "答辩提交期限"
  days          Int?                          // null = 不可自动计算（依命令/个案）
  fromAnchor    DeadlineAnchor                // filing|service|order
  basis         String                        // 文字说明，如 "自送达日起28天"
  rule          String                        // 依据条款，如 "UCPR r 14.3"
  displayOrder  Int      @default(0)
  @@index([versionId])
}

enum DeadlineRole { shared plaintiff defendant }
enum DeadlineAnchor { filing service order }

// ============ 算期配置（每法域一套）============
model ReckoningConfig {
  id             String   @id @default(cuid())
  jurisdiction   Jurisdiction @relation(fields: [jurisdictionId], references: [id], onDelete: Cascade)
  jurisdictionId String   @unique
  shortMax       Int      @default(0)        // "短期间"阈值: ≤此天数排除非开庭日(NSW=5,SG=6,其余0)
  ruleLabel      String                       // "UCPR r 1.11"
  holidays       Holiday[]
}

model Holiday {
  id        String   @id @default(cuid())
  config    ReckoningConfig @relation(fields: [configId], references: [id], onDelete: Cascade)
  configId  String
  date      DateTime @db.Date                 // 公共假日（法院关闭日）
  year      Int                               // 冗余，便于按年维护
  label     String?                           // "耶稣受难日"
  @@index([configId, year])
}

// ============ 全案进度沙盘配置（每法域一套）============
model SandboxConfig {
  id             String   @id @default(cuid())
  jurisdiction   Jurisdiction @relation(fields: [jurisdictionId], references: [id], onDelete: Cascade)
  jurisdictionId String   @unique
  basis          DeadlineAnchor @default(service) // 沙盘锚点: filing|service
  note           String   @db.Text
  totalLo        Int                           // 到一审判决总时长下限（月）
  totalHi        Int
  stages         SandboxStage[]
}

model SandboxStage {
  id          String   @id @default(cuid())
  sandbox     SandboxConfig @relation(fields: [sandboxId], references: [id], onDelete: Cascade)
  sandboxId   String
  nodeLocalKey String                          // 关联到 Node.localKey
  label       String
  fromMonth   Int
  toMonth     Int
  displayOrder Int     @default(0)
}

// ============ 用户与权限 ============
model User {
  id           String   @id @default(cuid())
  email        String   @unique
  name         String
  externalId   String?  @unique                // 来自 Auth0/Cognito 的 sub
  role         UserRole                         // 全局角色
  active       Boolean  @default(true)
  assignments  JurisdictionAssignment[]         // 外部律所: 负责哪些法域
  authored     NodeContentVersion[] @relation("authored")
  reviewed     NodeContentVersion[] @relation("reviewed")
  auditLogs    AuditLog[]
  createdAt    DateTime @default(now())
}

enum UserRole {
  hq_admin       // 总部管理员: 全部权限 + 用户管理
  hq_legal       // 总部法务: 审核、发布、查看全部法域
  firm_editor    // 外部律所: 仅编辑被分配法域的草稿，提交审核
  viewer         // 只读使用者（其他部门）
}

model JurisdictionAssignment {
  id             String   @id @default(cuid())
  user           User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId         String
  jurisdiction   Jurisdiction @relation(fields: [jurisdictionId], references: [id], onDelete: Cascade)
  jurisdictionId String
  @@unique([userId, jurisdictionId])
}

// ============ 审计日志 ============
model AuditLog {
  id         String   @id @default(cuid())
  user       User?    @relation(fields: [userId], references: [id])
  userId     String?
  action     String                            // "content.publish","content.edit","user.create"...
  entityType String                            // "NodeContentVersion","Jurisdiction"...
  entityId   String
  diff       Json?                             // 变更前后摘要
  ip         String?
  createdAt  DateTime @default(now())
  @@index([entityType, entityId])
  @@index([createdAt])
}
```

### 4.3 内容工作流状态机

```
[草稿 draft] ──提交审核──> [审核中 in_review] ──总部法务批准──> [已发布 published]
     ↑                            │
     └──────退回（附审核意见）──────┘
[已发布 published] ──发起修订──> 新建 draft 版本（versionNo+1），旧版仍 published 直到新版发布
```

- **任一时刻，每个节点最多一个 `published` 版本**（前台展示它）。
- 外部律所（`firm_editor`）只能创建/编辑被分配法域的 `draft`，并提交为 `in_review`。
- 总部法务（`hq_legal`）可将 `in_review` 改为 `published`（同时把旧 published 改为 `archived`）或退回 `draft`。
- 前台核查界面**只读取 `published` 版本**。预览模式下总部法务可看 `in_review`/`draft`。


---

## 5. 数据迁移：从原型到数据库

现有 `litflow-prototype.html` 内嵌的 `JURISDICTIONS`、`RECKONING`、`CASE_SANDBOX` 三个 JS 对象，是已经过法律核查的真实内容，**必须迁移，不可重造**。

### 5.1 字段映射表

| 原型数据结构 | → 数据库 | 说明 |
|---|---|---|
| `JURISDICTIONS[code]` | `Jurisdiction` 行 | code/name/system/court/note 直接对应 |
| `JURISDICTIONS[code].status` ("full"/"stub") | `Jurisdiction.reliability` | "full"→`full`，含 ⚠ 的泰越→`caution` |
| `JURISDICTIONS[code].flows[fc]` | `Flow` 行 | fc ∈ {litigation,service,discovery,interim} |
| `flow.nodes[i]` | `Node` 行 | id→localKey, phase/title/subtitle 直接对应 |
| `node.sub` | `Node.subFlowCode` | 可下钻的子流程 |
| `node.shared` 或 `node.roles` | `NodeContentVersion.panelContent` | 见下方 JSON 结构 |
| `panel.docs/risks/done/flags/ask/source/hq` | `panelContent` 内字符串数组 | 七个文本块 |
| `panel.deadlines[]` | `Deadline` 行（规范化） | label/days/from/basis/rule 对应 |
| `node.duration` | `NodeContentVersion.duration` (JSONB) | {lo,hi,unit,note,cum} |
| `RECKONING[code]` | `ReckoningConfig` + `Holiday[]` | shortMax/holidays/rule |
| `CASE_SANDBOX[code]` | `SandboxConfig` + `SandboxStage[]` | basis/note/totalLo/totalHi/stages |

### 5.2 panelContent 的 JSON 结构（迁移目标格式）

```jsonc
// 当原型节点用 shared（双视角通用）:
{
  "mode": "shared",
  "shared": {
    "docs":   ["文件1","文件2"],
    "risks":  ["风险点1"],
    "done":   ["完成标准1"],
    "flags":  ["异常信号1"],
    "ask":    ["回问1"],
    "source": ["UCPR Part 21"],
    "hq":     ["决策提醒1"]
  }
}
// 当原型节点用 roles（原告/被告内容不同）:
{
  "mode": "roles",
  "roles": {
    "plaintiff": { "docs":[...], "risks":[...], ... },
    "defendant": { "docs":[...], "risks":[...], ... }
  }
}
```
> 注意：`deadlines` 不放进 panelContent，而是抽出为规范化的 `Deadline` 行（因为要参与计算）。每条 deadline 带 `role` 字段标明属于 shared/plaintiff/defendant。

### 5.3 迁移脚本任务（交给 Claude Code）

1. 从 `litflow-prototype.html` 中提取 `JURISDICTIONS`/`RECKONING`/`CASE_SANDBOX`（它们是纯 JS 字面量，可用 Node 的 `vm` 模块或正则切出后 `eval` 到沙箱）。
2. 写一个一次性 seed 脚本（`prisma/seed.ts`），按 5.1 映射写入数据库。
3. 每个迁移进来的节点内容，初始 `status` 直接设为 `published`，`versionNo=1`，`authorId` 设为系统迁移账户。
4. **迁移后做断言校验**：法域数=6，节点数=74，期限数=99（与原型一致，见原型统计）。数目对不上即迁移有误。
5. 泰越法域的 `reliability` 必须为 `caution`，且其 note 字段保留原型中的 ⚠ 提示原文。

---

## 6. 算期引擎规格（核心资产 · 必须有测试）

这是整个系统最不能出错的部分——它决定"律师是否逾期"这一核查判断。**必须作为独立、纯函数、全单元测试覆盖的模块实现**（前后端共享，建议放在 shared 包）。

### 6.1 规则来源
各法域算期规则不同，由 `ReckoningConfig` 驱动：

| 法域 | shortMax | 规则依据 | 要点 |
|---|---|---|---|
| NSW | 5 | UCPR r 1.11 | 起算日不计；≤5天排除非开庭日；末日逢周末/假日顺延 |
| SG | 6 | ROC 2021 O.3 r.2 | ≤6天排除非开庭日；末日顺延 |
| CA | 0 | CCP 12a | 日历日；末日顺延（MSJ 例外，本系统暂不特殊处理 MSJ） |
| NY | 0 | CPLR 2103 | 日历日；末日顺延 |
| TH | 0 | 泰国 CPC（须当地律师确认） | 保守：日历日 + 末日顺延 |
| VN | 0 | 越南 CPC（须当地律师确认） | 保守：日历日 + 末日顺延 |

### 6.2 算法规格（伪代码，必须照此实现）

```
输入: startISO(锚点日期), days(期间天数), config(该法域 ReckoningConfig)
规则:
  - 起算日不计入（从 start 的次日开始计算）
  - 若 days <= config.shortMax：
       "短期间"——逐日推进，跳过非开庭日（周末 + 假日），直到累计 days 个开庭日
  - 否则（长期间，含 days==0 时不触发短期间分支）：
       due = start + days 个日历日；
       若 due 落在非开庭日，则顺延（roll forward）到下一个开庭日
  - 非开庭日 = 周六 | 周日 | 该法域 Holiday 表中的日期
输出: { dueISO, daysLeft（相对今天）, status: over|soon|ok }
       status: daysLeft<0→over; daysLeft<=7→soon; 否则 ok
注意: 全部用 UTC 日期运算，避免时区漂移；只比较"日"，不含时分秒。
```

### 6.3 必须通过的测试用例（来自原型已验证结果）

```
// NSW (shortMax=5, 含2026复活节假期)
computeDeadline("nsw","2026-03-02",28) === "2026-03-30"   // 28天答辩
computeDeadline("nsw","2026-03-06",28) === "2026-04-07"   // 末日4-3耶稣受难日,顺延过复活节到4-7
computeDeadline("nsw","2026-03-02",1)  === "2026-03-03"   // 短期间跳休息日
computeDeadline("nsw","2026-03-06",1)  === "2026-03-09"   // 周五+1→跳周末到周一

// SG (shortMax=6)
computeDeadline("sg","2026-03-02",21)  === "2026-03-23"   // 21天答辩
computeDeadline("sg","2026-03-13",21)  === "2026-04-06"   // 末日4-3耶稣受难日顺延到4-6周一
computeDeadline("sg","2026-03-02",6)   === "2026-03-10"   // 6天属SG短期间,排除休息日

// CA (shortMax=0, 末日顺延)
computeDeadline("ca","2026-03-02",30)  === "2026-04-01"   // 30天答辩
computeDeadline("ca","2026-04-30",30)  === "2026-06-01"   // 末日5-30周六顺延到6-1周一

// NY (shortMax=0)
computeDeadline("ny","2026-03-02",20)  === "2026-03-23"   // 20天答辩,末日3-22周日顺延
computeDeadline("ny","2026-03-02",30)  === "2026-04-01"   // 30天答辩

// TH / VN (保守日历日+顺延)
computeDeadline("th","2026-03-02",15)  === "2026-03-17"
computeDeadline("vn","2026-03-02",15)  === "2026-03-17"
```
> 这些断言取自原型实测结果。实现完成后跑通它们即证明算期逻辑正确迁移。

### 6.4 不可计算期限的处理
当 `Deadline.days == null` 或 `fromAnchor == order`（依法院命令/个案）：**不计算具体日期**，前台显示"依命令/个案"或"待输入锚点日期"，并展示 basis/rule 文字。**绝不臆造日期**——这是避免"虚假精确感"的硬要求。

---

## 7. 后端 API 契约（REST）

所有接口走 `/api/v1`。认证用 Bearer JWT（来自托管认证）。响应统一 `{ data, error }` 包络。

### 7.1 公开/只读（前台核查界面用，需登录，任何角色）
```
GET  /jurisdictions                      列出法域（含 reliability/note）
GET  /jurisdictions/:code/flows          某法域的流程与节点树（仅 published 内容）
GET  /nodes/:id/content                  某节点已发布内容（panel + deadlines + duration）
GET  /jurisdictions/:code/reckoning      算期配置（前端算期用）
GET  /jurisdictions/:code/sandbox        沙盘配置
POST /compute-deadlines                  入参{jurisdiction, anchors:{filing,service}}, 返回该法域所有可算期限的到期日
                                          （也可纯前端用 shared 包算，二选一）
```

### 7.2 内容维护（工作流，需 firm_editor / hq_legal）
```
POST  /nodes/:id/versions                创建草稿版本（firm_editor 限本人法域）
PUT   /versions/:id                       编辑草稿（仅 draft 可改）
POST  /versions/:id/submit                draft → in_review
POST  /versions/:id/approve               in_review → published（仅 hq_legal；旧published转archived）
POST  /versions/:id/reject                in_review → draft（附 reviewNote）
GET   /nodes/:id/versions                 版本历史（含 diff 对比）
GET   /versions/:id                       某版本详情（预览未发布内容）
```

### 7.3 配置维护（需 hq_admin / hq_legal）
```
PUT   /jurisdictions/:code/reckoning      更新算期配置
POST  /jurisdictions/:code/holidays       批量维护某年假日表
PUT   /jurisdictions/:code/sandbox        更新沙盘配置
```

### 7.4 用户与审计（需 hq_admin）
```
GET/POST/PUT  /users                      用户管理
POST          /users/:id/assignments      给外部律所分配负责法域
GET           /audit-logs                 审计日志查询（按实体/时间/用户筛选）
```

### 7.5 权限矩阵

| 操作 | viewer | firm_editor | hq_legal | hq_admin |
|---|:-:|:-:|:-:|:-:|
| 查看已发布内容 | ✓ | ✓ | ✓ | ✓ |
| 编辑草稿（本人法域） | | ✓ | ✓ | ✓ |
| 提交审核 | | ✓ | ✓ | ✓ |
| 批准发布 | | | ✓ | ✓ |
| 维护算期/沙盘配置 | | | ✓ | ✓ |
| 用户管理/分配法域 | | | | ✓ |
| 查看审计日志 | | | △本人 | ✓ |


---

## 8. 前端结构

### 8.1 两个界面区

系统有两个功能区，共享同一套设计语言（沿用原型的深色"案卷工作台"风格）：

**A. 核查界面（Console）** — 所有登录用户可用，是产品主体，直接迁移原型交互：
```
/console
  ├─ 左栏：法域选择器 + 流程切换 + 视角切换(原告/被告) + 关键日期输入(立案日/送达日)
  ├─ 中栏：流程图画布（按 phase 分组的可点击节点 + 子流程下钻 + 关键期限到期清单 + 全案进度沙盘）
  └─ 右栏：节点详情面板（八大信息区）
```

**B. 内容管理后台（Admin）** — firm_editor 及以上：
```
/admin
  ├─ /content        按法域→流程→节点浏览，编辑节点内容版本（草稿/审核/发布工作流）
  ├─ /content/:nodeId/edit   节点内容编辑器（七个文本块 + 期限表格 + 典型耗时表单 + 双视角切换）
  ├─ /content/:nodeId/history 版本历史与 diff 对比
  ├─ /config         算期配置（假日表按年维护）+ 沙盘配置（hq_legal+）
  ├─ /users          用户与法域分配（hq_admin）
  └─ /audit          审计日志（hq_admin）
```

### 8.2 组件迁移对照（原型 → React 组件）

| 原型函数 | → React 组件 | 备注 |
|---|---|---|
| `renderCanvas()` | `<FlowCanvas>` | 按 phase 分组渲染节点 |
| 节点渲染 + sub-tag 下钻 | `<FlowNode>` + 下钻状态 | 子流程栈用 React state/router |
| `renderInspector()` | `<NodeInspector>` | 八大信息区，按 role 取内容 |
| `renderTimeline()` | `<DeadlineList>` | 卡片式到期清单（已是修正后版本） |
| `renderSandbox()` | `<CaseSandbox>` | 泳道式沙盘，按 basis 取锚点 |
| `computeDeadline()` 等算期 | `shared/reckoning.ts` | **抽到前后端共享包**，配测试 |
| 视角/日期输入 state | `<ConsoleContext>` | React Context 管会话内选择 |

### 8.3 共享包（关键）
建一个 `packages/shared`（前后端都依赖）：
- `reckoning.ts`：算期引擎（第 6 节），纯函数 + 完整测试。
- `types.ts`：从 Prisma schema 派生的 TS 类型（PanelContent、Deadline、SandboxConfig 等），前后端共用，避免契约漂移。

### 8.4 设计语言（沿用原型，勿重造）
原型已有一套经过打磨的 design tokens，迁移时提取为 Tailwind theme：
- 背景 `#11130f`、面板 `#1a1d17`/`#21241d`、描边 `#33372c`
- 文字 `#e8e6dd`/`#a8a89c`/`#73746a`、强调金 `#c4a747`
- 阶段色：蓝(起诉)、青(证据)、紫(审判)、珊瑚(送达)、琥珀(保全)
- 状态色：逾期红 `#cf6363`、临近琥珀 `#d6a23e`、充裕绿 `#6faf5a`
- ⚠ caution 法域：在法域选择器和节点面板顶部显示醒目的可靠度提示条。

---

## 9. 分阶段实现任务（Claude Code 执行路线图）

按此顺序推进，每阶段交付可验证的成果。**不要跳阶段，不要一次性写完。**

### 阶段 0：项目脚手架（0.5 天）
- [ ] monorepo 结构：`apps/web`(React)、`apps/api`(NestJS)、`packages/shared`
- [ ] PostgreSQL（本地 Docker）+ Prisma 初始化
- [ ] 把第 4.2 节 Prisma schema 落地，`prisma migrate dev` 跑通
- **验证**：`prisma studio` 能看到所有空表

### 阶段 1：算期引擎 + 共享包（1 天）—— 先做这个，因为它是核心且独立
- [ ] `packages/shared/reckoning.ts` 按第 6.2 节实现
- [ ] 写单元测试，**必须通过第 6.3 节全部断言**
- [ ] `packages/shared/types.ts` 定义 PanelContent/Deadline 等类型
- **验证**：`npm test` 全绿，6.3 的 14 个用例全过

### 阶段 2：数据迁移（1 天）
- [ ] 写 `prisma/seed.ts`，按第 5 节从 `litflow-prototype.html` 提取并写入
- [ ] 运行后断言：法域=6、节点=74、期限=99；泰越 reliability=caution
- **验证**：`prisma studio` 看到 6 法域完整内容，数目校验通过

### 阶段 3：只读 API + 核查前台（2-3 天）—— 让产品主体先跑起来
- [ ] 实现第 7.1 节只读接口
- [ ] React 核查界面：迁移原型三栏布局与全部交互（第 8.2 节对照表）
- [ ] 前端接入算期引擎（用 shared 包）、沙盘、到期清单
- **验证**：能登录、选法域、点节点、切视角、输日期看到期日/沙盘——与原型行为一致

### 阶段 4：认证 + 权限（1-2 天）
- [ ] 接入托管认证（Auth0/Cognito），JWT 校验中间件
- [ ] 实现 UserRole + JurisdictionAssignment，第 7.5 节权限矩阵守卫
- **验证**：不同角色登录看到不同可用操作；firm_editor 越权被拒

### 阶段 5：内容工作流后台（3-4 天）—— 最复杂，放在权限之后
- [ ] NodeContentVersion 的草稿/审核/发布状态机（第 4.3 节）
- [ ] 内容编辑器（七文本块 + 期限表格 + 典型耗时 + 双视角）
- [ ] 版本历史 + diff 对比
- [ ] 前台只读 published、预览模式可看 draft/in_review
- **验证**：firm_editor 建草稿→提交；hq_legal 审核→发布；前台立即生效；可回滚

### 阶段 6：配置维护 + 审计（1-2 天）
- [ ] 算期配置/假日表/沙盘配置维护界面
- [ ] AuditLog 拦截器：所有写操作落审计
- [ ] 审计日志查询界面
- **验证**：改假日表后算期结果随之变化；所有改动有审计记录

### 阶段 7：部署（1 天）
- [ ] 容器化（Dockerfile + compose）
- [ ] 云部署（容器服务 + 托管 PostgreSQL），环境变量管理密钥
- [ ] HTTPS、数据库静态加密、自动备份
- **验证**：云端可访问，健康检查通过

**总估**：约 11-16 个工作日（单一全栈开发者 / Claude Code 协助）。

---

## 10. 非功能性要求

- **准确性优先**：任何法律内容展示，若来源版本为 `caution`，必须显示可靠度提示。期限不可计算时显示文字依据，绝不臆造日期。
- **内容可追溯**：每条已发布内容可追到版本、作者、审核人、发布时间、依据条款。
- **安全**：托管认证 + MFA；传输 TLS；数据库静态加密；密钥用云密钥管理服务，不入代码库；审计日志不可删改。
- **数据驻留**：确认云区域符合公司合规要求；若未来存案件数据，按法域隔离。
- **可维护性**：法律内容与代码分离（内容在 DB，可由非开发者维护）；假日表、期限、沙盘均为数据而非硬编码。
- **可观测**：结构化日志、错误监控（Sentry 等）、基本健康检查端点。
- **i18n 预留**：界面文案抽离，便于未来支持英文（外部律所可能需要）。

---

## 11. 风险与注意事项

1. **法律内容时效性**：法律规则会变（如新加坡 2021 改革、加州时常修订 CCP）。系统须支持定期复核；建议每条内容加"最后复核日期"字段（可在 NodeContentVersion 增 `lastReviewedAt`），超期提醒重审。
2. **算期引擎的局限**：当前实现处理了周末/假日顺延和短期间规则，但未覆盖各法域所有特例（如加州 MSJ 末日不顺延、某些"court days"细则）。文档第 6 节已注明；复杂特例应在内容层用"依命令/个案"兜底，而非强行计算。
3. **泰越内容的免责**：`caution` 法域内容是 AI 草稿 + 有限英文资料，正式使用前须当地律师审核固化。系统的工作流正是为此设计——让当地律所把草稿改为可信的已发布内容。
4. **不是法律意见**：前台须持续显示"本工具用于核查对照，不构成法律意见"。
5. **避免过度工程**：中等规模无需微服务、无需 K8s。单体 NestJS + 托管 PostgreSQL 足矣。

---

## 附录 A：原型数据统计（迁移校验基准）
- 法域：6（nsw, ca, ny, sg, th, vn）
- 流程类型：4（litigation, service, discovery, interim）
- 节点总数：74
- 期限总数：99
- 算期配置：6 法域各一套
- 沙盘配置：6 法域各一套（前4法域 basis=service，泰越 basis=filing）

## 附录 B：源文件清单
- `litflow-prototype.html`：合并后的单文件原型（数据 + 逻辑 + 界面），迁移的数据来源
- 拆分版（如提供）：`data.js`（数据层）、`app.js`（交互逻辑）、`index.html`（界面结构）
