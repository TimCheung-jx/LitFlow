import type { FlowData, ReckoningData, Role } from "../types";
import { deadlinesFor } from "../lib/node";
import { resolveDeadline, fmtDate, type Anchors } from "../lib/deadline";

interface Props {
  flow: FlowData;
  reckoning: ReckoningData | null;
  role: Role;
  anchors: Anchors;
}

export function DeadlineList({ flow, reckoning, role, anchors }: Props) {
  const anchorLbl = anchors.service
    ? `送达日 ${anchors.service}`
    : anchors.filing
      ? `立案日 ${anchors.filing}`
      : "";

  const marks = flow.nodes
    .flatMap((node) =>
      deadlinesFor(node, role).map((dl) => resolveDeadline(dl, reckoning, anchors)),
    )
    .filter((r) => r.computable && !r.pending && r.dueISO)
    .sort((a, b) => (a.dueISO! < b.dueISO! ? -1 : 1));

  if (marks.length === 0) {
    return (
      <div className="timeline">
        <div className="timeline-h">
          <span>关键期限 · 到期清单</span>
        </div>
        <div className="tl-empty">
          输入左侧"立案日"或"送达日"后，此处按紧迫度列出本流程所有可计算的法定期限（到期日 · 剩余天数）
        </div>
      </div>
    );
  }

  return (
    <div className="timeline">
      <div className="timeline-h">
        <span>关键期限 · 到期清单（按紧迫度排序）</span>
        <span className="anchor">{anchorLbl}</span>
      </div>
      <div className="tl-cards">
        {marks.map((m, i) => {
          const left = m.daysLeft!;
          const tag = left < 0 ? `已逾期 ${-left} 天` : left === 0 ? "今天到期" : `剩 ${left} 天`;
          return (
            <div className={"tl-card " + m.status} key={i}>
              <div className="tl-card-top">
                <span className="tl-card-dot" />
                <span className="tl-card-label">{m.label}</span>
              </div>
              <div className="tl-card-due">{fmtDate(m.dueISO!)}</div>
              <div className="tl-card-foot">
                <span className="tl-card-tag">{tag}</span>
                <span className="tl-card-rule">{m.rule || ""}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
