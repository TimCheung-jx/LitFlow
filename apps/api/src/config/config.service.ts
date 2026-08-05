import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthenticatedUser } from "../auth/auth.types";
import type { UpdateReckoningDto, HolidaysDto, UpdateSandboxDto } from "./dto";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

@Injectable()
export class ConfigService {
  constructor(private readonly prisma: PrismaService) {}

  private async requireJurisdiction(code: string) {
    const j = await this.prisma.jurisdiction.findUnique({ where: { code } });
    if (!j) throw new NotFoundException(`未知法域: ${code}`);
    return j;
  }

  private audit(
    tx: Prisma.TransactionClient,
    user: AuthenticatedUser,
    action: string,
    entityType: string,
    entityId: string,
    diff: Prisma.InputJsonValue,
  ) {
    return tx.auditLog.create({
      data: { userId: user.id, action, entityType, entityId, diff },
    });
  }

  // PUT /jurisdictions/:code/reckoning
  async updateReckoning(code: string, dto: UpdateReckoningDto, user: AuthenticatedUser) {
    const jur = await this.requireJurisdiction(code);
    const cfg = await this.prisma.reckoningConfig.findUnique({
      where: { jurisdictionId: jur.id },
    });
    if (!cfg) throw new NotFoundException(`法域 ${code} 无算期配置`);
    if (dto.shortMax !== undefined && (dto.shortMax < 0 || !Number.isInteger(dto.shortMax))) {
      throw new BadRequestException("shortMax 须为非负整数");
    }

    return this.prisma.$transaction(async (tx) => {
      const before = { shortMax: cfg.shortMax, ruleLabel: cfg.ruleLabel };
      const updated = await tx.reckoningConfig.update({
        where: { id: cfg.id },
        data: { shortMax: dto.shortMax, ruleLabel: dto.ruleLabel },
      });
      await this.audit(tx, user, "config.reckoning.update", "ReckoningConfig", cfg.id, {
        before,
        after: { shortMax: updated.shortMax, ruleLabel: updated.ruleLabel },
      });
      return updated;
    });
  }

  // POST /jurisdictions/:code/holidays —— 替换某年假日表
  async replaceHolidays(code: string, dto: HolidaysDto, user: AuthenticatedUser) {
    const jur = await this.requireJurisdiction(code);
    const cfg = await this.prisma.reckoningConfig.findUnique({
      where: { jurisdictionId: jur.id },
    });
    if (!cfg) throw new NotFoundException(`法域 ${code} 无算期配置`);
    if (!Number.isInteger(dto.year)) throw new BadRequestException("year 非法");
    for (const d of dto.dates ?? []) {
      if (!ISO_DATE.test(d)) throw new BadRequestException(`非法日期: ${d}`);
    }

    return this.prisma.$transaction(async (tx) => {
      const removed = await tx.holiday.findMany({
        where: { configId: cfg.id, year: dto.year },
        select: { label: true, date: true },
      });
      await tx.holiday.deleteMany({ where: { configId: cfg.id, year: dto.year } });
      await tx.holiday.createMany({
        data: dto.dates.map((d) => ({
          configId: cfg.id,
          date: new Date(d + "T00:00:00Z"),
          year: dto.year,
          label: d,
        })),
      });
      await this.audit(tx, user, "config.holidays.update", "ReckoningConfig", cfg.id, {
        year: dto.year,
        before: removed.map((h) => h.date.toISOString().slice(0, 10)),
        after: dto.dates,
      });
      return { year: dto.year, count: dto.dates.length };
    });
  }

  // PUT /jurisdictions/:code/sandbox
  async updateSandbox(code: string, dto: UpdateSandboxDto, user: AuthenticatedUser) {
    const jur = await this.requireJurisdiction(code);
    const cfg = await this.prisma.sandboxConfig.findUnique({
      where: { jurisdictionId: jur.id },
    });
    if (!cfg) throw new NotFoundException(`法域 ${code} 无沙盘配置`);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.sandboxConfig.update({
        where: { id: cfg.id },
        data: {
          basis: dto.basis,
          note: dto.note,
          totalLo: dto.totalLo,
          totalHi: dto.totalHi,
        },
      });
      if (dto.stages) {
        await tx.sandboxStage.deleteMany({ where: { sandboxId: cfg.id } });
        await tx.sandboxStage.createMany({
          data: dto.stages.map((s, i) => ({
            sandboxId: cfg.id,
            nodeLocalKey: s.nodeLocalKey,
            label: s.label,
            fromMonth: s.fromMonth,
            toMonth: s.toMonth,
            displayOrder: i,
          })),
        });
      }
      await this.audit(tx, user, "config.sandbox.update", "SandboxConfig", cfg.id, {
        after: { basis: updated.basis, totalLo: updated.totalLo, totalHi: updated.totalHi },
      });
      return updated;
    });
  }
}
