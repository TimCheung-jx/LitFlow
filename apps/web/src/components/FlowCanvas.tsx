import { Fragment } from "react";
import type { JurisdictionData, FlowData, NodeData, Role } from "../types";
import { useConsole } from "../ConsoleContext";
import { getFlow } from "../dataSource";
import { deadlinesFor } from "../lib/node";
import { resolveDeadline, type Anchors } from "../lib/deadline";
import { phaseColorClass } from "../lib/phase";
import { DeadlineList } from "./DeadlineList";
import { CaseSandbox } from "./CaseSandbox";

interface Props {
  jurisdiction: JurisdictionData;
  flow: FlowData;
  anchors: Anchors;
}

type Badge =
  | { kind: "due"; status: "over" | "soon" | "ok"; text: string }
  | { kind: "pending" }
  | null;

function nodeBadge(node: NodeData, j: JurisdictionData, role: Role, anchors: Anchors): Badge {
  const dls = deadlinesFor(node, role);
  for (const dl of dls) {
    const r = resolveDeadline(dl, j.reckoning, anchors);
    if (r.computable && !r.pending && r.daysLeft !== undefined) {
      const text = r.daysLeft < 0 ? `逾期${-r.daysLeft}天` : `剩${r.daysLeft}天`;
      return { kind: "due", status: r.status!, text };
    }
  }
  if (dls.some((d) => d.days !== null && d.fromAnchor !== "order")) return { kind: "pending" };
  return null;
}

export function FlowCanvas({ jurisdiction: j, flow, anchors }: Props) {
  const c = useConsole();
  const inSub = c.subStack.length > 0;
  const rootFlow = inSub ? getFlow(j, c.subStack[0]) : null;
  const crumb = rootFlow ? `${rootFlow.label} › ` : "";

  const groups: { phase: string; nodes: NodeData[] }[] = [];
  for (const node of flow.nodes) {
    const last = groups[groups.length - 1];
    if (last && last.phase === node.phase) last.nodes.push(node);
    else groups.push({ phase: node.phase, nodes: [node] });
  }

  const showSandbox = c.flowCode === "litigation" && j.sandbox;

  return (
    <main className="canvas">
      {inSub && (
        <button className="back" onClick={() => c.drillBack()}>
          ← 返回主流程
        </button>
      )}
      <div className="canvas-head">
        <h1>{flow.label}</h1>
        <span className="crumb">
          {crumb}
          {j.name}
        </span>
      </div>
      <div className="canvas-sub">{j.note}</div>

      {j.reliability === "caution" && (
        <div className="stub-msg" style={{ margin: "0 0 18px", textAlign: "left", maxWidth: "none" }}>
          <span className="badge">可靠度提示 · CAUTION</span>
          <p style={{ fontSize: "12.5px" }}>
            本法域内容为 <b>AI 草稿 + 有限资料</b>，主干可信但<b>须当地律师核实固化</b>后方可用于正式核查。期限按保守日历日推算，仅供参考。
          </p>
        </div>
      )}

      <DeadlineList flow={flow} reckoning={j.reckoning} role={c.role} anchors={anchors} />

      {showSandbox && j.sandbox && <CaseSandbox sandbox={j.sandbox} anchors={anchors} />}

      {groups.map((g, gi) => (
        <div className="phase-group" key={gi}>
          <div className="phase-label">{g.phase}</div>
          <div className="nodes">
            {g.nodes.map((node, ni) => {
              const badge = nodeBadge(node, j, c.role, anchors);
              const subFlow = node.subFlowCode ? getFlow(j, node.subFlowCode) : null;
              return (
                <Fragment key={node.localKey}>
                  <div
                    className={
                      "node " +
                      phaseColorClass(node.phase) +
                      (c.selectedNodeKey === node.localKey ? " sel" : "")
                    }
                    onClick={() => c.selectNode(node.localKey)}
                  >
                    <div className="nt">{node.title}</div>
                    <div className="ns">{node.subtitle ?? ""}</div>
                    {badge?.kind === "due" && (
                      <span className={"due " + badge.status}>{badge.text}</span>
                    )}
                    {badge?.kind === "pending" && <span className="due na">输入日期算期</span>}
                    {subFlow && (
                      <span
                        className="sub-tag"
                        onClick={(e) => {
                          e.stopPropagation();
                          c.drillInto(node.subFlowCode!);
                        }}
                      >
                        ▸ 含子流程：{subFlow.label} · 点击下钻
                      </span>
                    )}
                  </div>
                  {ni < g.nodes.length - 1 && (
                    <div className="flow-conn">
                      <svg width="12" height="14">
                        <line x1="6" y1="0" x2="6" y2="10" stroke="var(--line)" strokeWidth="1.5" />
                        <path d="M3 8L6 12L9 8" fill="none" stroke="var(--line)" strokeWidth="1.5" />
                      </svg>
                    </div>
                  )}
                </Fragment>
              );
            })}
          </div>
        </div>
      ))}
    </main>
  );
}
