/**
 * 从原型 docs/data.js 生成前台静态数据 fixture
 * 输出形态对齐规格 §7.1 API 返回契约，便于将来无缝切换到真实 API
 *
 * 运行：node scripts/gen-fixtures.mjs
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_JS = path.resolve(__dirname, "../../../docs/data.js");
const OUT = path.resolve(__dirname, "../src/data/litflow.json");

// ── 提取原型字面量 ────────────────────────────────────────────────
const src = fs.readFileSync(DATA_JS, "utf8").replace(/^const /gm, "var ");
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const { JURISDICTIONS, RECKONING, CASE_SANDBOX } = sandbox;

const FLOW_ORDER = ["litigation", "service", "discovery", "interim"];

// 七文本块（去掉 limits / deadlines）
const SEVEN = ["docs", "risks", "done", "flags", "ask", "source", "hq"];
function toPanel(p) {
  const out = {};
  for (const k of SEVEN) out[k] = p?.[k] ?? [];
  return out;
}

function anchorOf(from) {
  return from === "filing" ? "filing" : from === "service" ? "service" : "order";
}

const jurisdictions = Object.keys(JURISDICTIONS).map((code, jIdx) => {
  const j = JURISDICTIONS[code];
  const reliability = j.note.startsWith("⚠") ? "caution" : "full";

  // 算期配置
  const r = RECKONING[code];
  const reckoning = r
    ? { shortMax: r.shortMax, ruleLabel: r.rule, holidays: r.holidays ?? [] }
    : null;

  // 沙盘
  const s = CASE_SANDBOX[code];
  const sandboxCfg = s
    ? {
        basis: anchorOf(s.basis),
        note: s.note,
        totalLo: s.totalLo,
        totalHi: s.totalHi,
        stages: s.stages.map((st, i) => ({
          nodeLocalKey: st.node,
          label: st.label,
          fromMonth: st.fromMonth,
          toMonth: st.toMonth,
          displayOrder: i,
        })),
      }
    : null;

  // 流程与节点
  const flows = FLOW_ORDER.filter((fc) => j.flows[fc]).map((fc, fIdx) => {
    const f = j.flows[fc];
    const nodes = f.nodes.map((n, nIdx) => {
      // 内容（七块，按视角）
      let content;
      const deadlines = [];
      if (n.shared) {
        content = { mode: "shared", shared: toPanel(n.shared) };
        (n.shared.deadlines ?? []).forEach((d, di) =>
          deadlines.push({
            role: "shared",
            label: d.label,
            days: d.days ?? null,
            fromAnchor: anchorOf(d.from),
            basis: d.basis,
            rule: d.rule,
            displayOrder: di,
          }),
        );
      } else if (n.roles) {
        content = {
          mode: "roles",
          roles: {
            plaintiff: toPanel(n.roles.plaintiff),
            defendant: toPanel(n.roles.defendant),
          },
        };
        let order = 0;
        (n.roles.plaintiff.deadlines ?? []).forEach((d) =>
          deadlines.push({
            role: "plaintiff",
            label: d.label,
            days: d.days ?? null,
            fromAnchor: anchorOf(d.from),
            basis: d.basis,
            rule: d.rule,
            displayOrder: order++,
          }),
        );
        (n.roles.defendant.deadlines ?? []).forEach((d) =>
          deadlines.push({
            role: "defendant",
            label: d.label,
            days: d.days ?? null,
            fromAnchor: anchorOf(d.from),
            basis: d.basis,
            rule: d.rule,
            displayOrder: order++,
          }),
        );
      } else {
        content = { mode: "shared", shared: toPanel({}) };
      }

      return {
        localKey: n.id,
        phase: n.phase,
        title: n.title,
        subtitle: n.subtitle ?? null,
        subFlowCode: n.sub ?? null,
        displayOrder: nIdx,
        duration: n.duration ?? null,
        content,
        deadlines,
      };
    });

    return { code: fc, label: f.label, displayOrder: fIdx, nodes };
  });

  return {
    code,
    name: j.name,
    system: j.system,
    court: j.court,
    reliability,
    note: j.note,
    displayOrder: jIdx,
    reckoning,
    sandbox: sandboxCfg,
    flows,
  };
});

// ── 校验 ──────────────────────────────────────────────────────────
let nodeCount = 0, dlCount = 0;
for (const j of jurisdictions)
  for (const f of j.flows) {
    nodeCount += f.nodes.length;
    for (const n of f.nodes) dlCount += n.deadlines.length;
  }
const cautionCount = jurisdictions.filter((j) => j.reliability === "caution").length;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ jurisdictions }, null, 2), "utf8");

console.log(`生成 ${OUT}`);
console.log(`法域=${jurisdictions.length} 节点=${nodeCount} 期限=${dlCount} caution=${cautionCount}`);
if (jurisdictions.length !== 6 || nodeCount !== 84 || dlCount !== 111 || cautionCount !== 2) {
  console.error("✗ 数量断言失败");
  process.exit(1);
}
console.log("✓ 数量断言通过 (6/84/111/2)");
