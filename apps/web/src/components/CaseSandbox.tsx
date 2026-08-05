import type { SandboxData } from "../types";
import { monthsSince, type Anchors } from "../lib/deadline";

interface Props {
  sandbox: SandboxData;
  anchors: Anchors;
}

const LANE_COLORS = ["sb-blue", "sb-teal", "sb-teal2", "sb-purple", "sb-purple2"];

export function CaseSandbox({ sandbox, anchors }: Props) {
  const maxM = sandbox.totalHi;
  const anchorDate = sandbox.basis === "filing" ? anchors.filing : anchors.service;
  const anchorName = sandbox.basis === "filing" ? "立案" : "送达";
  const elapsed = anchorDate ? monthsSince(anchorDate) : null;

  const ticks = [];
  for (let m = 0; m <= maxM; m += 3) {
    ticks.push(
      <span className="sb-tick" style={{ left: `${(m / maxM) * 100}%` }} key={m}>
        {m}月
      </span>,
    );
  }

  let nowLine = null;
  let warn = null;
  if (elapsed !== null) {
    const pct = Math.min((elapsed / maxM) * 100, 100);
    nowLine = (
      <div className="sb-nowline" style={{ left: `${pct}%` }}>
        <span className="sb-nowline-lbl">今天 · 第 {elapsed.toFixed(1)} 月</span>
      </div>
    );
    const expected = sandbox.stages.filter((s) => elapsed >= s.fromMonth).pop();
    if (elapsed > maxM) {
      warn = (
        <div className="sb-warn over">
          已超过一审判决的现实区间上限（约 {sandbox.totalHi} 个月）。若仍未判决，应要求律师书面说明延误原因与补救计划。
        </div>
      );
    } else if (expected) {
      warn = (
        <div className="sb-warn">
          按实务惯例，{anchorName}后第 {elapsed.toFixed(1)} 月通常应已进入或完成「{expected.label}
          」阶段。请对照律师报告核对实际进度；若明显滞后，要求其说明原因。
        </div>
      );
    }
  }

  return (
    <div className="sandbox">
      <div className="sb-head">
        <span>
          全案进度沙盘 · 到一审判决约 {sandbox.totalLo}–{sandbox.totalHi} 个月
        </span>
        <span className="sb-sub">实务惯例 · 非法定 · 阶段可并行</span>
      </div>
      <div className="sb-lanes">
        {nowLine}
        {sandbox.stages.map((s, i) => {
          const left = (s.fromMonth / maxM) * 100;
          const width = ((s.toMonth - s.fromMonth) / maxM) * 100;
          const cls = LANE_COLORS[i] ?? "sb-teal";
          const labelInside = width >= 18;
          return (
            <div className="sb-lane" key={i}>
              <div className="sb-lane-name">{s.label}</div>
              <div className="sb-lane-track">
                <div className={"sb-bar " + cls} style={{ left: `${left}%`, width: `${width}%` }}>
                  {labelInside && (
                    <span className="sb-bar-lbl">
                      第 {s.fromMonth}–{s.toMonth} 月
                    </span>
                  )}
                </div>
                {!labelInside && (
                  <span className="sb-bar-lbl-out" style={{ left: `calc(${left + width}% + 6px)` }}>
                    第 {s.fromMonth}–{s.toMonth} 月
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="sb-axis">{ticks}</div>
      {warn}
      <div className="sb-note">{sandbox.note}</div>
    </div>
  );
}
