// 版本 diff 单测
import { describe, it, expect } from "vitest";
import { diffStringArrays, diffPanels, hasChanges } from "./diff";
import type { PanelContent } from "./types";

const empty: PanelContent = {
  docs: [], risks: [], done: [], flags: [], ask: [], source: [], hq: [],
};

describe("diffStringArrays", () => {
  it("检出新增与移除", () => {
    const d = diffStringArrays(["a", "b", "c"], ["b", "c", "d"]);
    expect(d.added).toEqual(["d"]);
    expect(d.removed).toEqual(["a"]);
  });

  it("无变化返回空", () => {
    const d = diffStringArrays(["a", "b"], ["a", "b"]);
    expect(d.added).toEqual([]);
    expect(d.removed).toEqual([]);
  });

  it("全新增", () => {
    const d = diffStringArrays([], ["x", "y"]);
    expect(d.added).toEqual(["x", "y"]);
    expect(d.removed).toEqual([]);
  });
});

describe("diffPanels", () => {
  it("仅返回有变化的字段", () => {
    const oldP: PanelContent = { ...empty, docs: ["诉状"], risks: ["时效"] };
    const newP: PanelContent = { ...empty, docs: ["诉状", "誓章"], risks: ["时效"] };
    const d = diffPanels(oldP, newP);
    expect(Object.keys(d)).toEqual(["docs"]);
    expect(d.docs).toEqual({ added: ["誓章"], removed: [] });
    expect(hasChanges(d)).toBe(true);
  });

  it("完全相同 → 无变化", () => {
    const p: PanelContent = { ...empty, docs: ["a"], done: ["b"] };
    const d = diffPanels(p, p);
    expect(hasChanges(d)).toBe(false);
  });

  it("检出字段被清空（移除）", () => {
    const oldP: PanelContent = { ...empty, flags: ["异常1", "异常2"] };
    const d = diffPanels(oldP, empty);
    expect(d.flags).toEqual({ added: [], removed: ["异常1", "异常2"] });
  });
});
