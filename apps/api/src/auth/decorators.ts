import { SetMetadata, createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { PermissionAction } from "@litflow/shared";
import type { AuthenticatedUser } from "./auth.types";

// 标记无需认证的公开端点（如健康检查）
export const IS_PUBLIC = "isPublic";
export const Public = () => SetMetadata(IS_PUBLIC, true);

// 声明端点所需权限（PermissionsGuard 据此调用 can()）
export const REQUIRE_PERMISSION = "requirePermission";
export const RequirePermission = (action: PermissionAction) =>
  SetMetadata(REQUIRE_PERMISSION, action);

// 取当前已认证用户
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const req = ctx.switchToHttp().getRequest();
    return req.user;
  },
);
