// 权限矩阵单测 —— 覆盖规格 §7.5 每一格 + firm_editor 跨法域越权
import { describe, it, expect } from "vitest";
import { can, type PermissionAction } from "./permissions";
import type { UserRole } from "./types";

const ROLES: UserRole[] = ["viewer", "firm_editor", "hq_legal", "hq_admin"];

// §7.5 矩阵期望值（firm_editor 的内容操作以"本人法域"为前提，单列测试）
// 行=action，列顺序 = ROLES
const MATRIX: Record<PermissionAction, [boolean, boolean, boolean, boolean]> = {
  "content.view":     [true,  true,  true,  true],
  // content.edit/submit 对 firm_editor 取决于法域归属，这里给"本人法域"场景
  "content.edit":     [false, true,  true,  true],
  "content.submit":   [false, true,  true,  true],
  "content.approve":  [false, false, true,  true],
  "config.maintain":  [false, false, true,  true],
  "user.manage":      [false, false, false, true],
  "audit.view":       [false, false, true,  true],
};

describe("权限矩阵 §7.5", () => {
  for (const action of Object.keys(MATRIX) as PermissionAction[]) {
    describe(action, () => {
      ROLES.forEach((role, i) => {
        const expected = MATRIX[action][i];
        it(`${role} → ${expected ? "允许" : "拒绝"}`, () => {
          // 对 firm_editor 的内容操作，提供匹配的法域归属
          const ctx =
            role === "firm_editor"
              ? { role, assignedJurisdictions: ["nsw"], targetJurisdiction: "nsw" }
              : { role };
          expect(can(action, ctx)).toBe(expected);
        });
      });
    });
  }
});

describe("firm_editor 法域边界", () => {
  it("编辑被分配法域 → 允许", () => {
    expect(
      can("content.edit", {
        role: "firm_editor",
        assignedJurisdictions: ["nsw", "sg"],
        targetJurisdiction: "sg",
      }),
    ).toBe(true);
  });

  it("编辑未分配法域 → 拒绝（越权）", () => {
    expect(
      can("content.edit", {
        role: "firm_editor",
        assignedJurisdictions: ["nsw"],
        targetJurisdiction: "ca",
      }),
    ).toBe(false);
  });

  it("未指明目标法域 → 拒绝（保守）", () => {
    expect(
      can("content.edit", { role: "firm_editor", assignedJurisdictions: ["nsw"] }),
    ).toBe(false);
  });

  it("提交审核同样受法域边界约束", () => {
    expect(
      can("content.submit", {
        role: "firm_editor",
        assignedJurisdictions: ["nsw"],
        targetJurisdiction: "vn",
      }),
    ).toBe(false);
  });
});

describe("hq 角色不受法域边界限制", () => {
  it("hq_legal 可编辑任意法域（无需 assignment）", () => {
    expect(can("content.edit", { role: "hq_legal", targetJurisdiction: "th" })).toBe(true);
  });
  it("hq_admin 可编辑任意法域", () => {
    expect(can("content.edit", { role: "hq_admin", targetJurisdiction: "th" })).toBe(true);
  });
});
