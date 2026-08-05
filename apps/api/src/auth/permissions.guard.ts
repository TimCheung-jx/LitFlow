import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { can, type PermissionAction } from "@litflow/shared";
import { REQUIRE_PERMISSION } from "./decorators";
import type { AuthenticatedUser } from "./auth.types";

// 强制 §7.5 权限矩阵：读取端点声明的 @RequirePermission，调用 shared 的 can()。
// 未声明权限的端点（如只读接口）放行——登录校验已由 JwtAuthGuard 完成。
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const action = this.reflector.getAllAndOverride<PermissionAction>(REQUIRE_PERMISSION, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!action) return true;

    const req = ctx.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const user = req.user;
    if (!user) throw new ForbiddenException("未认证");

    // 目标法域来自路由参数（如 /jurisdictions/:code/...）或请求体
    const params = req.params as Record<string, string>;
    const body = req.body as { jurisdiction?: string } | undefined;
    const targetJurisdiction = params.code ?? body?.jurisdiction;

    const allowed = can(action, {
      role: user.role,
      assignedJurisdictions: user.assignedJurisdictions,
      targetJurisdiction,
    });
    if (!allowed) throw new ForbiddenException("权限不足");
    return true;
  }
}
