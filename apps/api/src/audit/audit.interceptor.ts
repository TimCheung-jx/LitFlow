import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { tap } from "rxjs";
import { PrismaService } from "../prisma/prisma.service";
import { SELF_AUDITED } from "./audit.decorator";
import type { AuthenticatedUser } from "../auth/auth.types";

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

// 安全网：所有写操作落审计（规格 §10）。
// 已自行记录 rich 审计的端点（@SelfAudited）跳过，避免重复。
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  intercept(ctx: ExecutionContext, next: CallHandler) {
    const req = ctx.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const isWrite = WRITE_METHODS.has(req.method);
    const selfAudited = this.reflector.getAllAndOverride<boolean>(SELF_AUDITED, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);

    if (!isWrite || selfAudited) return next.handle();

    return next.handle().pipe(
      tap(() => {
        const user = req.user;
        if (!user) return;
        const params = (req.params ?? {}) as Record<string, string>;
        // 写失败会抛错、不进 tap，故此处仅记成功的写操作
        void this.prisma.auditLog
          .create({
            data: {
              userId: user.id,
              action: `${req.method} ${req.route?.path ?? req.url}`,
              entityType: "http",
              entityId: params.id ?? params.code ?? "",
              ip: req.ip ?? null,
            },
          })
          .catch(() => undefined);
      }),
    );
  }
}
