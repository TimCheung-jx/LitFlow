import { describe, it, expect, vi } from "vitest";
import { BadRequestException } from "@nestjs/common";
import { ConfigService } from "./config.service";
import type { AuthenticatedUser } from "../auth/auth.types";

const hqLegal: AuthenticatedUser = {
  id: "l1", email: "legal@hq.com", role: "hq_legal", assignedJurisdictions: [],
};

function makeService(opts: { hasConfig?: boolean } = {}) {
  const tx = {
    reckoningConfig: {
      update: vi.fn().mockResolvedValue({ shortMax: 7, ruleLabel: "X" }),
    },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
  };
  const prisma = {
    jurisdiction: { findUnique: vi.fn().mockResolvedValue({ id: "j1", code: "nsw" }) },
    reckoningConfig: {
      findUnique: vi
        .fn()
        .mockResolvedValue(opts.hasConfig === false ? null : { id: "c1", shortMax: 5, ruleLabel: "UCPR r 1.11" }),
    },
    $transaction: vi.fn().mockImplementation(async (cb: (t: typeof tx) => unknown) => cb(tx)),
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const svc = new ConfigService(prisma as any);
  return { svc, tx };
}

describe("ConfigService.updateReckoning", () => {
  it("拒绝负的 shortMax", async () => {
    const { svc } = makeService();
    await expect(svc.updateReckoning("nsw", { shortMax: -1 }, hqLegal)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it("更新成功并落 rich 审计（含 before/after）", async () => {
    const { svc, tx } = makeService();
    await svc.updateReckoning("nsw", { shortMax: 7 }, hqLegal);

    expect(tx.reckoningConfig.update).toHaveBeenCalled();
    const auditArg = tx.auditLog.create.mock.calls[0][0];
    expect(auditArg.data.action).toBe("config.reckoning.update");
    expect(auditArg.data.userId).toBe("l1");
    expect(auditArg.data.diff).toMatchObject({
      before: { shortMax: 5 },
      after: { shortMax: 7 },
    });
  });
});
