// 版本内容 diff（规格 §7.2 版本历史含 diff 对比）—— 纯函数
import type { PanelContent } from "./types";

export interface FieldDiff {
  added: string[];
  removed: string[];
}

const PANEL_FIELDS: (keyof PanelContent)[] = [
  "docs", "risks", "done", "flags", "ask", "source", "hq",
];

// 比较两个字符串数组（视为集合），返回新增 / 移除
export function diffStringArrays(oldArr: string[], newArr: string[]): FieldDiff {
  const oldSet = new Set(oldArr);
  const newSet = new Set(newArr);
  return {
    added: newArr.filter((x) => !oldSet.has(x)),
    removed: oldArr.filter((x) => !newSet.has(x)),
  };
}

export type PanelDiff = Partial<Record<keyof PanelContent, FieldDiff>>;

// 比较两个 PanelContent，仅返回有变化的字段
export function diffPanels(oldP: PanelContent, newP: PanelContent): PanelDiff {
  const result: PanelDiff = {};
  for (const field of PANEL_FIELDS) {
    const d = diffStringArrays(oldP[field] ?? [], newP[field] ?? []);
    if (d.added.length > 0 || d.removed.length > 0) {
      result[field] = d;
    }
  }
  return result;
}

export function hasChanges(diff: PanelDiff): boolean {
  return Object.keys(diff).length > 0;
}
