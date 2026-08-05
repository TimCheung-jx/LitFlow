import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class NodesService {
  constructor(private readonly prisma: PrismaService) {}

  // GET /nodes/:id/content —— 该节点已发布版本的面板内容 + 期限 + 典型耗时
  async content(nodeId: string) {
    const version = await this.prisma.nodeContentVersion.findFirst({
      where: { nodeId, status: "published" },
      orderBy: { versionNo: "desc" },
      include: {
        deadlines: { orderBy: { displayOrder: "asc" } },
        node: { select: { localKey: true, title: true, subtitle: true, phase: true } },
      },
    });
    if (!version) throw new NotFoundException(`节点 ${nodeId} 无已发布内容`);

    return {
      nodeId,
      localKey: version.node.localKey,
      title: version.node.title,
      subtitle: version.node.subtitle,
      phase: version.node.phase,
      versionNo: version.versionNo,
      publishedAt: version.publishedAt,
      content: version.panelContent,
      duration: version.duration,
      deadlines: version.deadlines.map((d) => ({
        role: d.role,
        label: d.label,
        days: d.days,
        fromAnchor: d.fromAnchor,
        basis: d.basis,
        rule: d.rule,
        displayOrder: d.displayOrder,
      })),
    };
  }
}
