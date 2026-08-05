import type { ReactNode } from "react";
import type { JurisdictionData, FlowData, Role } from "../types";
import { panelFor, deadlinesFor, isSharedView } from "../lib/node";
import { resolveDeadline, fmtDate, type Anchors } from "../lib/deadline";

interface Props {
  jurisdiction: JurisdictionData;
  flow: FlowData;
  selectedNodeKey: string | null;
  role: Role;
  anchors: Anchors;
}

const EMPTY = (
  <div className="insp-empty">
    <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3">
      <path d="M9 12h6M9 16h6M9 8h6M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" />
    </svg>
    <div>
      点击任一流程节点
      <br />
      查看文件清单、可计算期限、完成标准、异常信号、回问清单、法条出处与总部决策提醒
    </div>
  </div>
);

function Section({ cls, ico, title, items }: { cls: string; ico: string; title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div className={"sect s-" + cls}>
      <div className="sect-h">
        <span className={"ico " + cls}>{ico}</span>
        {title}
      </div>
      <ul>
        {items.map((i, idx) => (
          <li key={idx}>{i}</li>
        ))}
      </ul>
    </div>
  );
}

export function NodeInspector({ jurisdiction: j, flow, selectedNodeKey, role, anchors }: Props) {
  const node = selectedNodeKey ? flow.nodes.find((n) => n.localKey === selectedNodeKey) : undefined;

  if (!node) return <aside className="inspector">{EMPTY}</aside>;

  const p = panelFor(node, role);
  const roleLabel = isSharedView(node)
    ? "双视角通用"
    : role === "plaintiff"
      ? "原告 / 申索方视角"
      : "被告 / 应诉方视角";

  const dls = deadlinesFor(node, role);
  const shortName = j.name.replace(/^.*· /, "");

  return (
    <aside className="inspector">
      <div className="insp-head">
        <div className="ik">
          {flow.label} · {node.phase}
        </div>
        <h2>{node.title}</h2>
        <span className="role-badge">{roleLabel}</span>
      </div>
      <div className="insp-body">
        <Section cls="docs" ico="📄" title="所需法律文件清单" items={p.docs} />

        {dls.length > 0 && (
          <div className="sect">
            <div className="sect-h">
              <span className="ico deadline">⏱</span>期限计算
            </div>
            {dls.map((dl, i) => {
              const r = resolveDeadline(dl, j.reckoning, anchors);
              let pill: ReactNode;
              let body: ReactNode;
              if (!r.computable) {
                pill = <span className="dl-pill na">依命令/个案</span>;
                body = (
                  <div className="dl-meta">
                    {dl.basis}
                    <br />
                    依据：<b>{dl.rule}</b>
                  </div>
                );
              } else if (r.pending) {
                const need = dl.fromAnchor === "filing" ? "立案日" : "送达日";
                pill = <span className="dl-pill na">待输入{need}</span>;
                body = (
                  <div className="dl-meta">
                    {dl.basis}
                    <br />
                    依据：<b>{dl.rule}</b>
                  </div>
                );
              } else {
                const left = r.daysLeft!;
                const txt = left < 0 ? `已逾期 ${-left} 天` : `剩余 ${left} 天`;
                pill = <span className={"dl-pill " + r.status}>{txt}</span>;
                body = (
                  <div className="dl-meta">
                    到期：<b>{fmtDate(r.dueISO!)}</b>
                    <br />
                    {dl.basis} · 依据 <b>{dl.rule}</b>
                  </div>
                );
              }
              return (
                <div className="dl-item" key={i}>
                  <div className="dl-top">
                    <span className="dl-label">{dl.label}</span>
                    {pill}
                  </div>
                  {body}
                </div>
              );
            })}
          </div>
        )}

        {node.duration && (
          <div className="sect">
            <div className="sect-h">
              <span className="ico dur">⧗</span>典型耗时（实务惯例）
            </div>
            <div className="dl-item">
              <div className="dl-top">
                <span className="dl-label">本阶段通常耗时</span>
                <span className="dl-pill dur-pill">
                  {node.duration.lo}–{node.duration.hi} {node.duration.unit}
                </span>
              </div>
              <div className="dl-meta">
                {node.duration.note}
                <br />
                累计参照：<b>{node.duration.cum}</b>
              </div>
            </div>
            <div className="dur-disc">
              区间为{shortName}商事实务惯例，<b>非法定期限</b>，仅供判断律师报告进度是否合理。
            </div>
          </div>
        )}

        <Section cls="done" ico="✓" title="完成标准（合格判断）" items={p.done} />
        <Section cls="flags" ico="⚠" title="异常信号（报告中要警觉）" items={p.flags} />
        <Section cls="ask" ico="?" title="回问清单（可直接质问律师）" items={p.ask} />
        <Section cls="risks" ico="▣" title="常见风险点 / 易遗漏" items={p.risks} />
        <Section cls="source" ico="§" title="依据法条 / 规则出处" items={p.source} />
        <Section cls="hq" ico="◆" title="需总部确认 / 决策事项" items={p.hq} />
      </div>
      <div className="disclaimer">
        <b>核查提示：</b>本工具用于对照外国律师报告、识别遗漏与异常，<b>不构成法律意见</b>
        。期限按 {j.reckoning?.ruleLabel ?? "当地规则"}{" "}
        推算（含末日顺延），仍以法院实际认定为准；投入正式核查前须经当地执业律师复核。
      </div>
    </aside>
  );
}
