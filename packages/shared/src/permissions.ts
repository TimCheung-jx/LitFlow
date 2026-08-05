// 权限矩阵（规格 §7.5）—— 纯函数，前后端共用
// 前台据此显隐操作；后端 Guard 据此强制。任何越权判断都在此集中决策。

import type { UserRole } from "./types";

export type PermissionAction =
  | "content.view"      // 查看已发布内容
  | "content.edit"      // 编辑草稿（firm_editor 限本人法域）
  | "content.submit"    // 提交审核
  | "content.approve"   // 批准发布
  | "config.maintain"   // 维护算期/沙盘配置
  | "user.manage"       // 用户管理 / 分配法域
  | "audit.view";       // 查看审计日志

export interface PermissionContext {
  role: UserRole;
  // firm_editor 被分配负责的法域 code 列表
  assignedJurisdictions?: readonly string[];
  // 本次操作的目标法域 code（编辑/提交内容时需要）
  targetJurisdiction?: string;
}

const HQ = (role: UserRole): boolean => role === "hq_admin" || role === "hq_legal";

/**
 * 判断某角色在给定上下文中能否执行某操作。
 * 规格 §7.5 权限矩阵的唯一实现来源。
 */
export function can(action: PermissionAction, ctx: PermissionContext): boolean {
  const { role } = ctx;

  switch (action) {
    case "content.view":
      // 任何已登录用户均可查看已发布内容
      return true;

    case "content.edit":
    case "content.submit": {
      if (HQ(role)) return true;
      if (role === "firm_editor") {
        // 外部律所只能操作被分配法域，且必须指明目标法域
        if (!ctx.targetJurisdiction) return false;
        return (ctx.assignedJurisdictions ?? []).includes(ctx.targetJurisdiction);
      }
      return false;
    }

    case "content.approve":
    case "config.maintain":
      // 仅总部法务及以上
      return HQ(role);

    case "user.manage":
      // 仅总部管理员
      return role === "hq_admin";

    case "audit.view":
      // hq_admin 全量；hq_legal 仅本人（"本人"过滤在数据层实现，此处放行 HQ）
      return HQ(role);

    default:
      return false;
  }
}
