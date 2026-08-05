import { Injectable, NotFoundException } from "@nestjs/common";
import { computeDeadline } from "@litflow/shared";
import { PrismaService } from "../prisma/prisma.service";

export interface ComputeAnchors {
  filing: string | null;
  service: string | null;
}

@Injectable()
export class ComputeService {
  constructor(private readonly prisma: PrismaService) {}

  // POST /compute-deadlines —— 算出该法域所有可计算期限的到期日
  async compute(code: string, anchors: ComputeAnchors) {
    const jur = await this.prisma.jurisdiction.findUnique({ where: { code } });
    if (!jur) throw new NotFoundException(`未知法域: ${code}`);

    const cfg = await this.prisma.reckoningConfig.findUnique({
      where: { jurisdictionId: jur.id },
      include: { holidays: true },
    });
    if (!cfg) throw new NotFoundException(`法域 ${code} 无算期配置`);

    const reckoning = {
      shortMax: cfg.shortMax,
      ruleLabel: cfg.ruleLabel,
      holidays: cfg.holidays.map((h) => h.date.toISOString().slice(0, 10)),
    };

    const deadlines = await this.prisma.deadline.findMany({
      where: {
        version: { status: "published", node: { flow: { jurisdictionId: jur.id } } },
      },
      include: { version: { include: { node: { select: { localKey: true } } } } },
    });

    return deadlines.map((d) => {
      const anchor =
        d.fromAnchor === "filing" ? anchors.filing : d.fromAnchor === "service" ? anchors.service : null;

      // 不可计算：依命令/个案 或 缺锚点日期 —— 不臆造日期（规格 §6.4）
      if (d.days === null || d.fromAnchor === "order" || !anchor) {
        return {
          nodeLocalKey: d.version.node.localKey,
          role: d.role,
          label: d.label,
          basis: d.basis,
          rule: d.rule,
          computable: d.days !== null && d.fromAnchor !== "order",
          due: null,
        };
      }

      const r = computeDeadline(anchor, d.days, reckoning);
      return {
        nodeLocalKey: d.version.node.localKey,
        role: d.role,
        label: d.label,
        basis: d.basis,
        rule: d.rule,
        computable: true,
        due: r,
      };
    });
  }
}
