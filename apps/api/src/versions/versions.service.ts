import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { can, canTransition, isEditable, diffPanels, type WorkflowAction } from "@litflow/shared";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../auth/auth.types";
import type { UpdateDraftDto } from "./dto";

// 含节点→流程→法域的版本查询，用于法域归属与审计
const VERSION_WITH_JUR = {
  node: { include: { flow: { include: { jurisdiction: { select: { code: true } } } } } },
} satisfies Prisma.NodeContentVersionInclude;

@Injectable()
export class VersionsService {
  constructor(private readonly prisma: PrismaService) {}

  // firm_editor 只能操作被分配法域；hq_legal/hq_admin 不受限（§7.5）
  // 版本路由无 :code 参数，guard 无法解析法域，故由 service 据 DB 上下文权威裁决。
  private assertJurisdiction(user: AuthenticatedUser, code: string): void {
    const allowed = can("content.edit", {
      role: user.role,
      assignedJurisdictions: user.assignedJurisdictions,
      targetJurisdiction: code,
    });
    if (!allowed) throw new ForbiddenException(`无权操作法域 ${code} 的内容`);
  }

  // 审批/退回为审核动作，仅 hq_legal/hq_admin（§7.5）
  private assertReviewer(user: AuthenticatedUser): void {
    if (!can("content.approve", { role: user.role })) {
      throw new ForbiddenException("仅总部法务可审批或退回");
    }
  }

  private audit(
    tx: Prisma.TransactionClient,
    user: AuthenticatedUser,
    action: string,
    versionId: string,
    diff?: Prisma.InputJsonValue,
  ) {
    return tx.auditLog.create({
      data: {
        userId: user.id,
        action,
        entityType: "NodeContentVersion",
        entityId: versionId,
        diff,
      },
    });
  }

  // POST /nodes/:id/versions —— 基于最新版本新建草稿（versionNo+1）
  async createDraft(nodeId: string, user: AuthenticatedUser) {
    const node = await this.prisma.node.findUnique({
      where: { id: nodeId },
      include: { flow: { include: { jurisdiction: { select: { code: true } } } } },
    });
    if (!node) throw new NotFoundException(`未知节点: ${nodeId}`);
    this.assertJurisdiction(user, node.flow.jurisdiction.code);

    const latest = await this.prisma.nodeContentVersion.findFirst({
      where: { nodeId },
      orderBy: { versionNo: "desc" },
      include: { deadlines: true },
    });

    const versionNo = (latest?.versionNo ?? 0) + 1;
    const panelContent: Prisma.InputJsonValue =
      (latest?.panelContent as Prisma.InputJsonValue) ?? { mode: "shared", shared: {} };

    return this.prisma.$transaction(async (tx) => {
      const version = await tx.nodeContentVersion.create({
        data: {
          nodeId,
          versionNo,
          status: "draft",
          panelContent,
          duration: (latest?.duration as Prisma.InputJsonValue) ?? undefined,
          authorId: user.id,
          deadlines: latest
            ? {
                create: latest.deadlines.map((d) => ({
                  role: d.role,
                  label: d.label,
                  days: d.days,
                  fromAnchor: d.fromAnchor,
                  basis: d.basis,
                  rule: d.rule,
                  displayOrder: d.displayOrder,
                })),
              }
            : undefined,
        },
      });
      await this.audit(tx, user, "content.create", version.id);
      return version;
    });
  }

  // PUT /versions/:id —— 仅 draft 可改
  async updateDraft(versionId: string, dto: UpdateDraftDto, user: AuthenticatedUser) {
    const version = await this.prisma.nodeContentVersion.findUnique({
      where: { id: versionId },
      include: VERSION_WITH_JUR,
    });
    if (!version) throw new NotFoundException(`未知版本: ${versionId}`);
    if (!isEditable(version.status)) {
      throw new ConflictException(`版本状态「${version.status}」不可编辑（仅 draft）`);
    }
    this.assertJurisdiction(user, version.node.flow.jurisdiction.code);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.nodeContentVersion.update({
        where: { id: versionId },
        data: {
          panelContent:
            dto.panelContent !== undefined
              ? (dto.panelContent as Prisma.InputJsonValue)
              : undefined,
          duration:
            dto.duration !== undefined ? (dto.duration as Prisma.InputJsonValue) : undefined,
        },
      });
      if (dto.deadlines) {
        await tx.deadline.deleteMany({ where: { versionId } });
        await tx.deadline.createMany({
          data: dto.deadlines.map((d, i) => ({
            versionId,
            role: d.role,
            label: d.label,
            days: d.days,
            fromAnchor: d.fromAnchor,
            basis: d.basis,
            rule: d.rule,
            displayOrder: d.displayOrder ?? i,
          })),
        });
      }
      await this.audit(tx, user, "content.edit", versionId);
      return updated;
    });
  }

  // 工作流转换：submit / approve / reject
  async transition(
    versionId: string,
    action: WorkflowAction,
    user: AuthenticatedUser,
    reviewNote?: string,
  ) {
    const version = await this.prisma.nodeContentVersion.findUnique({
      where: { id: versionId },
      include: VERSION_WITH_JUR,
    });
    if (!version) throw new NotFoundException(`未知版本: ${versionId}`);

    const check = canTransition(version.status, action);
    if (!check.allowed) throw new ConflictException(check.reason);

    // submit 受法域边界约束（firm_editor 限本人法域）；approve/reject 仅审核者
    if (action === "submit") {
      this.assertJurisdiction(user, version.node.flow.jurisdiction.code);
    } else if (action === "approve" || action === "reject") {
      this.assertReviewer(user);
    }

    return this.prisma.$transaction(async (tx) => {
      if (action === "approve") {
        // 不变量：发布前把该节点现有 published 转 archived，保证最多一个 published
        await tx.nodeContentVersion.updateMany({
          where: { nodeId: version.nodeId, status: "published", id: { not: versionId } },
          data: { status: "archived" },
        });
        const updated = await tx.nodeContentVersion.update({
          where: { id: versionId },
          data: { status: "published", publishedAt: new Date(), reviewerId: user.id },
        });
        await this.audit(tx, user, "content.publish", versionId);
        return updated;
      }

      if (action === "reject") {
        const updated = await tx.nodeContentVersion.update({
          where: { id: versionId },
          data: { status: "draft", reviewerId: user.id, reviewNote: reviewNote ?? null },
        });
        await this.audit(tx, user, "content.reject", versionId);
        return updated;
      }

      // submit
      const updated = await tx.nodeContentVersion.update({
        where: { id: versionId },
        data: { status: "in_review" },
      });
      await this.audit(tx, user, "content.submit", versionId);
      return updated;
    });
  }

  // GET /nodes/:id/versions —— 版本历史（含与前一版本的 diff）。暴露未发布草稿，需编辑权限。
  async listVersions(nodeId: string, user: AuthenticatedUser) {
    const node = await this.prisma.node.findUnique({
      where: { id: nodeId },
      include: { flow: { include: { jurisdiction: { select: { code: true } } } } },
    });
    if (!node) throw new NotFoundException(`未知节点: ${nodeId}`);
    this.assertJurisdiction(user, node.flow.jurisdiction.code);

    const versions = await this.prisma.nodeContentVersion.findMany({
      where: { nodeId },
      orderBy: { versionNo: "asc" },
      include: { author: { select: { name: true } }, reviewer: { select: { name: true } } },
    });

    return versions.map((v, i) => {
      const prev = i > 0 ? versions[i - 1] : null;
      const diff = prev ? this.panelDiff(prev.panelContent, v.panelContent) : null;
      return {
        id: v.id,
        versionNo: v.versionNo,
        status: v.status,
        author: v.author.name,
        reviewer: v.reviewer?.name ?? null,
        reviewNote: v.reviewNote,
        publishedAt: v.publishedAt,
        createdAt: v.createdAt,
        diffFromPrev: diff,
      };
    });
  }

  // GET /versions/:id —— 单版本详情（预览未发布内容），需编辑权限
  async getVersion(versionId: string, user: AuthenticatedUser) {
    const version = await this.prisma.nodeContentVersion.findUnique({
      where: { id: versionId },
      include: {
        deadlines: { orderBy: { displayOrder: "asc" } },
        node: { include: { flow: { include: { jurisdiction: { select: { code: true } } } } } },
      },
    });
    if (!version) throw new NotFoundException(`未知版本: ${versionId}`);
    this.assertJurisdiction(user, version.node.flow.jurisdiction.code);
    return version;
  }

  // 计算两版本面板内容 diff（按 shared / roles 模式分别比对）
  private panelDiff(prevJson: unknown, curJson: unknown): unknown {
    const prev = prevJson as { mode?: string; shared?: any; roles?: any };
    const cur = curJson as { mode?: string; shared?: any; roles?: any };
    if (cur?.mode === "shared" && prev?.mode === "shared") {
      return { shared: diffPanels(prev.shared, cur.shared) };
    }
    if (cur?.mode === "roles" && prev?.mode === "roles") {
      return {
        plaintiff: diffPanels(prev.roles.plaintiff, cur.roles.plaintiff),
        defendant: diffPanels(prev.roles.defendant, cur.roles.defendant),
      };
    }
    return { modeChanged: true };
  }
}
