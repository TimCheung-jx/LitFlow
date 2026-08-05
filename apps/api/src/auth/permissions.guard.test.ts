// PermissionsGuard 单测 —— 验证 §7.5 在 NestJS 层的强制（含目标法域提取）
import { describe, it, expect } from "vitest";
import { ForbiddenException } from "@nestjs/common";
import type { Reflector } from "@nestjs/core";
import type { ExecutionContext } from "@nestjs/common";
import type { PermissionAction } from "@litflow/shared";
import { PermissionsGuard } from "./permissions.guard";
import type { AuthenticatedUser } from "./auth.types";

// 构造一个最小 ExecutionContext，注入 request.user / params / body
function makeCtx(
  action: PermissionAction | undefined,
  user: AuthenticatedUser | undefined,
  params: Record<string, string> = {},
  body: Record<string, unknown> = {},
): { ctx: ExecutionContext; reflector: Reflector } {
  const reflector = {
    getAllAndOverride: () => action,
  } as unknown as Reflector;

  const ctx = {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user, params, body }) }),
  } as unknown as ExecutionContext;

  return { ctx, reflector };
}

const firmEditor: AuthenticatedUser = {
  id: "u1",
  email: "lawyer@firm.com",
  role: "firm_editor",
  assignedJurisdictions: ["nsw"],
};

describe("PermissionsGuard", () => {
  it("无 @RequirePermission 的端点放行（只读接口）", () => {
    const { ctx, reflector } = makeCtx(undefined, firmEditor);
    const guard = new PermissionsGuard(reflector);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it("firm_editor 编辑被分配法域（params.code=nsw）→ 放行", () => {
    const { ctx, reflector } = makeCtx("content.edit", firmEditor, { code: "nsw" });
    const guard = new PermissionsGuard(reflector);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it("firm_editor 编辑未分配法域（params.code=ca）→ 拒绝", () => {
    const { ctx, reflector } = makeCtx("content.edit", firmEditor, { code: "ca" });
    const guard = new PermissionsGuard(reflector);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it("目标法域可从请求体 jurisdiction 提取", () => {
    const { ctx, reflector } = makeCtx("content.edit", firmEditor, {}, { jurisdiction: "ca" });
    const guard = new PermissionsGuard(reflector);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it("firm_editor 试图维护配置 → 拒绝", () => {
    const { ctx, reflector } = makeCtx("config.maintain", firmEditor, { code: "nsw" });
    const guard = new PermissionsGuard(reflector);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it("缺少 user → 拒绝", () => {
    const { ctx, reflector } = makeCtx("content.view", undefined);
    const guard = new PermissionsGuard(reflector);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
