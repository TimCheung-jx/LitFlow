/**
 * LitFlow 数据迁移 seed
 * 从 docs/data.js 提取原型数据并写入数据库
 *
 * 迁移规则见规格文档 §5
 * 运行：pnpm exec prisma db seed
 */

import { PrismaClient, Reliability, FlowCode, DeadlineAnchor, DeadlineRole } from "@prisma/client";
import * as fs from "fs";
import * as path from "path";
import * as vm from "vm";

const prisma = new PrismaClient();

// ── 从 data.js 提取原型数据 ───────────────────────────────────────────
function loadPrototypeData() {
  const dataPath = path.resolve(__dirname, "../docs/data.js");
  const src = fs.readFileSync(dataPath, "utf8").replace(/^const /gm, "var ");
  const sandbox: Record<string, unknown> = {};
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  return {
    JURISDICTIONS: sandbox.JURISDICTIONS as Record<string, JurisdictionRaw>,
    RECKONING:     sandbox.RECKONING     as Record<string, ReckoningRaw>,
    CASE_SANDBOX:  sandbox.CASE_SANDBOX  as Record<string, SandboxRaw>,
  };
}

// ── 原型数据类型 ─────────────────────────────────────────────────────
interface PanelRaw {
  docs?:      string[];
  limits?:    string[];
  deadlines?: DeadlineRaw[];
  risks?:     string[];
  done?:      string[];
  flags?:     string[];
  ask?:       string[];
  source?:    string[];
  hq?:        string[];
}

interface DeadlineRaw {
  label: string;
  days:  number | null;
  from:  string;   // 'filing'|'service'|'order'
  basis: string;
  rule:  string;
}

interface NodeRaw {
  id:        string;
  phase:     string;
  title:     string;
  subtitle?: string;
  sub?:      string;
  duration?: unknown;
  shared?:   PanelRaw;
  roles?: {
    plaintiff: PanelRaw;
    defendant: PanelRaw;
  };
}

interface FlowRaw {
  label: string;
  nodes: NodeRaw[];
}

interface JurisdictionRaw {
  name:   string;
  system: string;
  court:  string;
  status: string;
  note:   string;
  flows:  Record<string, FlowRaw>;
}

interface ReckoningRaw {
  shortMax:  number;
  holidays:  string[];
  rule:      string;
}

interface SandboxStageRaw {
  node:      string;
  label:     string;
  fromMonth: number;
  toMonth:   number;
}

interface SandboxRaw {
  basis:   string;
  note:    string;
  stages:  SandboxStageRaw[];
  totalLo: number;
  totalHi: number;
}

// ── 辅助：将 panel 内容转为 panelContent JSONB 结构 ──────────────────
function toPanelContent(panel: PanelRaw) {
  return {
    docs:   panel.docs   ?? [],
    risks:  panel.risks  ?? [],
    done:   panel.done   ?? [],
    flags:  panel.flags  ?? [],
    ask:    panel.ask    ?? [],
    source: panel.source ?? [],
    hq:     panel.hq     ?? [],
  };
}

// ── 辅助：映射 DeadlineAnchor ─────────────────────────────────────────
function toAnchor(from: string): DeadlineAnchor {
  if (from === "filing")  return DeadlineAnchor.filing;
  if (from === "service") return DeadlineAnchor.service;
  return DeadlineAnchor.order;
}

// ── 主函数 ────────────────────────────────────────────────────────────
async function main() {
  const { JURISDICTIONS, RECKONING, CASE_SANDBOX } = loadPrototypeData();

  // 创建系统迁移账户
  const systemUser = await prisma.user.upsert({
    where:  { email: "system@litflow.internal" },
    update: {},
    create: {
      email: "system@litflow.internal",
      name:  "系统迁移账户",
      role:  "hq_admin",
    },
  });

  const FLOW_ORDER: FlowCode[] = ["litigation", "service", "discovery", "interim"];
  const jurCodes = Object.keys(JURISDICTIONS);

  let totalNodes     = 0;
  let totalDeadlines = 0;

  for (let jIdx = 0; jIdx < jurCodes.length; jIdx++) {
    const jcode = jurCodes[jIdx];
    const jRaw  = JURISDICTIONS[jcode];

    // 泰越 note 以 ⚠ 开头 → caution
    const reliability: Reliability = jRaw.note.startsWith("⚠")
      ? Reliability.caution
      : Reliability.full;

    const jurisdiction = await prisma.jurisdiction.upsert({
      where:  { code: jcode },
      update: {},
      create: {
        code:         jcode,
        name:         jRaw.name,
        system:       jRaw.system,
        court:        jRaw.court,
        reliability,
        note:         jRaw.note,
        displayOrder: jIdx,
      },
    });

    // ── 算期配置 ────────────────────────────────────────────────────
    const rRaw = RECKONING[jcode];
    if (rRaw) {
      const reckoningConfig = await prisma.reckoningConfig.upsert({
        where:  { jurisdictionId: jurisdiction.id },
        update: {},
        create: {
          jurisdictionId: jurisdiction.id,
          shortMax:       rRaw.shortMax,
          ruleLabel:      rRaw.rule,
        },
      });

      // 幂等：先删再建（seed 重跑时 config 已 upsert，假日需重建）
      await prisma.holiday.deleteMany({ where: { configId: reckoningConfig.id } });
      await prisma.holiday.createMany({
        data: rRaw.holidays.map((dateStr) => {
          const date = new Date(dateStr + "T00:00:00Z");
          return {
            configId: reckoningConfig.id,
            date,
            year:     date.getUTCFullYear(),
            label:    dateStr,
          };
        }),
      });
    }

    // ── 沙盘配置 ────────────────────────────────────────────────────
    const sRaw = CASE_SANDBOX[jcode];
    if (sRaw) {
      const sandboxConfig = await prisma.sandboxConfig.upsert({
        where:  { jurisdictionId: jurisdiction.id },
        update: {},
        create: {
          jurisdictionId: jurisdiction.id,
          basis:          toAnchor(sRaw.basis),
          note:           sRaw.note,
          totalLo:        sRaw.totalLo,
          totalHi:        sRaw.totalHi,
        },
      });

      await prisma.sandboxStage.deleteMany({ where: { sandboxId: sandboxConfig.id } });
      await prisma.sandboxStage.createMany({
        data: sRaw.stages.map((stage, sIdx) => ({
          sandboxId:    sandboxConfig.id,
          nodeLocalKey: stage.node,
          label:        stage.label,
          fromMonth:    stage.fromMonth,
          toMonth:      stage.toMonth,
          displayOrder: sIdx,
        })),
      });
    }

    // ── 流程与节点 ──────────────────────────────────────────────────
    const flowCodes = FLOW_ORDER.filter((fc) => jRaw.flows[fc]);
    for (let fIdx = 0; fIdx < flowCodes.length; fIdx++) {
      const fcode  = flowCodes[fIdx];
      const fRaw   = jRaw.flows[fcode];

      const flow = await prisma.flow.upsert({
        where:  { jurisdictionId_code: { jurisdictionId: jurisdiction.id, code: fcode } },
        update: {},
        create: {
          jurisdictionId: jurisdiction.id,
          code:           fcode,
          label:          fRaw.label,
          displayOrder:   fIdx,
        },
      });

      for (let nIdx = 0; nIdx < fRaw.nodes.length; nIdx++) {
        const nRaw = fRaw.nodes[nIdx];

        const node = await prisma.node.upsert({
          where:  { flowId_localKey: { flowId: flow.id, localKey: nRaw.id } },
          update: {},
          create: {
            flowId:       flow.id,
            localKey:     nRaw.id,
            phase:        nRaw.phase,
            title:        nRaw.title,
            subtitle:     nRaw.subtitle ?? null,
            subFlowCode:  nRaw.sub ? (nRaw.sub as FlowCode) : null,
            displayOrder: nIdx,
          },
        });
        totalNodes++;

        // 构建 panelContent
        let panelContent: unknown;
        if (nRaw.shared) {
          panelContent = {
            mode:   "shared",
            shared: toPanelContent(nRaw.shared),
          };
        } else if (nRaw.roles) {
          panelContent = {
            mode:  "roles",
            roles: {
              plaintiff: toPanelContent(nRaw.roles.plaintiff),
              defendant: toPanelContent(nRaw.roles.defendant),
            },
          };
        } else {
          panelContent = { mode: "shared", shared: toPanelContent({}) };
        }

        // 幂等：重跑时先清该节点的旧版本（期限随级联删除），再建
        await prisma.nodeContentVersion.deleteMany({ where: { nodeId: node.id } });
        const version = await prisma.nodeContentVersion.create({
          data: {
            nodeId:       node.id,
            versionNo:    1,
            status:       "published",
            panelContent: panelContent as object,
            duration:     nRaw.duration ? (nRaw.duration as object) : undefined,
            authorId:     systemUser.id,
            publishedAt:  new Date(),
          },
        });

        // ── 期限（规范化）──────────────────────────────────────────
        const collectDeadlines = async (
          panel: PanelRaw | undefined,
          role: DeadlineRole,
          startOrder: number,
        ) => {
          if (!panel?.deadlines) return startOrder;
          for (let dIdx = 0; dIdx < panel.deadlines.length; dIdx++) {
            const dRaw = panel.deadlines[dIdx];
            await prisma.deadline.create({
              data: {
                versionId:    version.id,
                role,
                label:        dRaw.label,
                days:         dRaw.days ?? null,
                fromAnchor:   toAnchor(dRaw.from),
                basis:        dRaw.basis,
                rule:         dRaw.rule,
                displayOrder: startOrder + dIdx,
              },
            });
            totalDeadlines++;
          }
          return startOrder + (panel.deadlines?.length ?? 0);
        };

        if (nRaw.shared) {
          await collectDeadlines(nRaw.shared, DeadlineRole.shared, 0);
        } else if (nRaw.roles) {
          const nextOrder = await collectDeadlines(nRaw.roles.plaintiff, DeadlineRole.plaintiff, 0);
          await collectDeadlines(nRaw.roles.defendant, DeadlineRole.defendant, nextOrder);
        }
      }
    }

    console.log(`✓ ${jcode} (${jRaw.name}) — reliability=${reliability}`);
  }

  // ── 断言校验 ──────────────────────────────────────────────────────
  const dbJurCount  = await prisma.jurisdiction.count();
  const dbNodeCount = await prisma.node.count();
  const dbDlCount   = await prisma.deadline.count();
  const cautionCount = await prisma.jurisdiction.count({ where: { reliability: "caution" } });

  console.log("\n── 迁移断言校验 ──────────────────────────────");
  console.log(`法域数:   ${dbJurCount}  (期望 6)  ${dbJurCount  === 6  ? "✓" : "✗ FAIL"}`);
  console.log(`节点数:   ${dbNodeCount} (期望 84) ${dbNodeCount === 84 ? "✓" : "✗ FAIL"}`);
  console.log(`期限数:   ${dbDlCount}   (期望 111) ${dbDlCount   === 111 ? "✓" : "✗ FAIL"}`);
  console.log(`caution:  ${cautionCount} (期望 2)  ${cautionCount === 2  ? "✓" : "✗ FAIL"}`);

  if (dbJurCount !== 6 || dbNodeCount !== 84 || dbDlCount !== 111 || cautionCount !== 2) {
    throw new Error("迁移数量断言失败，请检查 seed 逻辑");
  }

  console.log("\n✅ 数据迁移完成，所有断言通过");
}

main()
  .catch((e) => {
    console.error("Seed 失败:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
