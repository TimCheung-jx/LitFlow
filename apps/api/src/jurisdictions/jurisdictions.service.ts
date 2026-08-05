import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

const FLOW_ORDER = ["litigation", "service", "discovery", "interim"] as const;

@Injectable()
export class JurisdictionsService {
  constructor(private readonly prisma: PrismaService) {}

  // GET /jurisdictions
  async list() {
    return this.prisma.jurisdiction.findMany({
      orderBy: { displayOrder: "asc" },
      select: {
        code: true,
        name: true,
        system: true,
        court: true,
        reliability: true,
        note: true,
        displayOrder: true,
      },
    });
  }

  private async requireByCode(code: string) {
    const j = await this.prisma.jurisdiction.findUnique({ where: { code } });
    if (!j) throw new NotFoundException(`未知法域: ${code}`);
    return j;
  }

  // GET /jurisdictions/:code/flows —— 仅结构（节点内容另经 /nodes/:id/content 取已发布版本）
  async flows(code: string) {
    const jur = await this.requireByCode(code);
    const flows = await this.prisma.flow.findMany({
      where: { jurisdictionId: jur.id },
      orderBy: { displayOrder: "asc" },
      include: {
        nodes: {
          orderBy: { displayOrder: "asc" },
          select: {
            id: true,
            localKey: true,
            phase: true,
            title: true,
            subtitle: true,
            subFlowCode: true,
            displayOrder: true,
          },
        },
      },
    });

    return {
      code: jur.code,
      name: jur.name,
      system: jur.system,
      court: jur.court,
      reliability: jur.reliability,
      note: jur.note,
      flows: flows.sort(
        (a, b) => FLOW_ORDER.indexOf(a.code) - FLOW_ORDER.indexOf(b.code),
      ),
    };
  }

  // GET /jurisdictions/:code/reckoning
  async reckoning(code: string) {
    const jur = await this.requireByCode(code);
    const cfg = await this.prisma.reckoningConfig.findUnique({
      where: { jurisdictionId: jur.id },
      include: { holidays: { orderBy: { date: "asc" } } },
    });
    if (!cfg) throw new NotFoundException(`法域 ${code} 无算期配置`);

    return {
      shortMax: cfg.shortMax,
      ruleLabel: cfg.ruleLabel,
      holidays: cfg.holidays.map((h) => h.date.toISOString().slice(0, 10)),
    };
  }

  // GET /jurisdictions/:code/sandbox
  async sandbox(code: string) {
    const jur = await this.requireByCode(code);
    const cfg = await this.prisma.sandboxConfig.findUnique({
      where: { jurisdictionId: jur.id },
      include: { stages: { orderBy: { displayOrder: "asc" } } },
    });
    if (!cfg) throw new NotFoundException(`法域 ${code} 无沙盘配置`);

    return {
      basis: cfg.basis,
      note: cfg.note,
      totalLo: cfg.totalLo,
      totalHi: cfg.totalHi,
      stages: cfg.stages.map((s) => ({
        nodeLocalKey: s.nodeLocalKey,
        label: s.label,
        fromMonth: s.fromMonth,
        toMonth: s.toMonth,
        displayOrder: s.displayOrder,
      })),
    };
  }
}
