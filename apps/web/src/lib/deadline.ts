// 期限解析与日期格式化
// 算期核心复用 @litflow/shared（前后端同一纯函数，避免契约漂移）

import { computeDeadline } from "@litflow/shared";
import type { DeadlineRecord, ReckoningData, DeadlineAnchor } from "../types";

export interface ResolvedDeadline extends DeadlineRecord {
  computable: boolean;          // false = 依命令/个案，不可算
  pending: boolean;             // true = 可算但缺锚点日期
  dueISO?: string;
  daysLeft?: number;
  status?: "over" | "soon" | "ok";
}

export interface Anchors {
  filing: string | null;
  service: string | null;
}

function anchorDate(from: DeadlineAnchor, anchors: Anchors): string | null {
  if (from === "filing") return anchors.filing;
  if (from === "service") return anchors.service;
  return null; // order
}

export function resolveDeadline(
  dl: DeadlineRecord,
  reckoning: ReckoningData | null,
  anchors: Anchors,
): ResolvedDeadline {
  // 不可计算：依法院命令 / 个案
  if (dl.days === null || dl.fromAnchor === "order" || !reckoning) {
    return { ...dl, computable: false, pending: false };
  }
  const anchor = anchorDate(dl.fromAnchor, anchors);
  if (!anchor) {
    return { ...dl, computable: true, pending: true };
  }
  const r = computeDeadline(anchor, dl.days, reckoning);
  return { ...dl, computable: true, pending: false, ...r };
}

const WD = ["日", "一", "二", "三", "四", "五", "六"];

export function fmtDate(isoStr: string): string {
  const d = new Date(isoStr + "T00:00:00Z");
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day} 周${WD[d.getUTCDay()]}`;
}

// 自锚点日期至今的月数（近似，天/30.44）
export function monthsSince(isoStr: string | null): number | null {
  if (!isoStr) return null;
  const start = new Date(isoStr + "T00:00:00Z");
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  return (today.getTime() - start.getTime()) / 86_400_000 / 30.44;
}
