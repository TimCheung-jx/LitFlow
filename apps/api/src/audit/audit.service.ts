import { Injectable } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../auth/auth.types";

export interface AuditQuery {
  entityType?: string;
  entityId?: string;
  userId?: string;
  from?: string; // ISO
  to?: string;   // ISO
  page?: number;
  limit?: number;
}

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  // GET /audit-logs —— hq_admin 全量；hq_legal 仅本人（§7.5）
  async query(q: AuditQuery, requester: AuthenticatedUser) {
    const where: Prisma.AuditLogWhereInput = {};

    // hq_legal 强制只看自己的审计
    if (requester.role === "hq_legal") {
      where.userId = requester.id;
    } else if (q.userId) {
      where.userId = q.userId;
    }

    if (q.entityType) where.entityType = q.entityType;
    if (q.entityId) where.entityId = q.entityId;
    if (q.from || q.to) {
      where.createdAt = {};
      if (q.from) where.createdAt.gte = new Date(q.from);
      if (q.to) where.createdAt.lte = new Date(q.to);
    }

    const page = Math.max(1, q.page ?? 1);
    const limit = Math.min(MAX_LIMIT, Math.max(1, q.limit ?? DEFAULT_LIMIT));

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: { user: { select: { name: true, email: true } } },
      }),
    ]);

    return { rows, total, page, limit };
  }
}
