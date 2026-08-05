// 工作流状态机单测 —— 覆盖规格 §4.3 所有合法 + 非法转换
import { describe, it, expect } from "vitest";
import { canTransition, isEditable, isPublic, type WorkflowAction } from "./workflow";
import type { ContentStatus } from "./types";

describe("工作流状态机 §4.3", () => {
  describe("合法转换", () => {
    const legal: [ContentStatus, WorkflowAction, ContentStatus][] = [
      ["draft", "submit", "in_review"],
      ["in_review", "approve", "published"],
      ["in_review", "reject", "draft"],
      ["published", "revise", "draft"],
    ];
    for (const [from, action, to] of legal) {
      it(`${from} --${action}--> ${to}`, () => {
        const r = canTransition(from, action);
        expect(r.allowed).toBe(true);
        expect(r.to).toBe(to);
      });
    }
  });

  describe("非法转换被拒", () => {
    const illegal: [ContentStatus, WorkflowAction][] = [
      ["draft", "approve"],
      ["draft", "reject"],
      ["draft", "revise"],
      ["in_review", "submit"],
      ["in_review", "revise"],
      ["published", "submit"],
      ["published", "approve"],
      ["published", "reject"],
      ["archived", "submit"],
      ["archived", "approve"],
      ["archived", "reject"],
      ["archived", "revise"],
    ];
    for (const [from, action] of illegal) {
      it(`${from} --${action}--> 拒绝`, () => {
        const r = canTransition(from, action);
        expect(r.allowed).toBe(false);
        expect(r.reason).toBeTruthy();
        expect(r.to).toBeUndefined();
      });
    }
  });

  describe("可编辑性 / 可见性", () => {
    it("仅 draft 可编辑", () => {
      expect(isEditable("draft")).toBe(true);
      expect(isEditable("in_review")).toBe(false);
      expect(isEditable("published")).toBe(false);
      expect(isEditable("archived")).toBe(false);
    });
    it("仅 published 对前台可见", () => {
      expect(isPublic("published")).toBe(true);
      expect(isPublic("draft")).toBe(false);
      expect(isPublic("in_review")).toBe(false);
      expect(isPublic("archived")).toBe(false);
    });
  });
});
