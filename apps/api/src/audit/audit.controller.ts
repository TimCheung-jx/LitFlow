import { Controller, Get, Query } from "@nestjs/common";
import { AuditService, type AuditQuery } from "./audit.service";
import { RequirePermission, CurrentUser } from "../auth/decorators";
import type { AuthenticatedUser } from "../auth/auth.types";
import { ok } from "../common/response";

@Controller("audit-logs")
export class AuditController {
  constructor(private readonly svc: AuditService) {}

  // §7.4：hq_admin 全量 / hq_legal 限本人（guard 放行 HQ，service 内再按角色收窄）
  @RequirePermission("audit.view")
  @Get()
  async list(@Query() q: AuditQuery, @CurrentUser() user: AuthenticatedUser) {
    const result = await this.svc.query(
      {
        entityType: q.entityType,
        entityId: q.entityId,
        userId: q.userId,
        from: q.from,
        to: q.to,
        page: q.page ? Number(q.page) : undefined,
        limit: q.limit ? Number(q.limit) : undefined,
      },
      user,
    );
    return { data: result.rows, error: null, meta: { total: result.total, page: result.page, limit: result.limit } };
  }
}
