// VersionsService 工作流单测 —— 验证状态机门槛、审核权限、以及
// "发布时归档旧 published" 这一核心不变量（§4.3）。用 mock Prisma，无需真实 DB。
import { describe, it, expect, vi, beforeEach } from "vitest";
import { ConflictException, ForbiddenException } from "@nestjs/common";
import { VersionsService } from "./versions.service";
import type { AuthenticatedUser } from "../auth/auth.types";

const hqLegal: AuthenticatedUser = {
  id: "hq1", email: "legal@hq.com", role: "hq_legal", assignedJurisdictions: [],
};
const firmNsw: AuthenticatedUser = {
  id: "f1", email: "f@firm.com", role: "firm_editor", assignedJurisdictions: ["nsw"],
};

function versionRecord(status: string, code = "nsw") {
  return {
    id: "v1",
    nodeId: "n1",
    status,
    node: { flow: { jurisdiction: { code } } },
  };
}

function makeService(version: ReturnType<typeof versionRecord>) {
  const tx = {
    nodeContentVersion: {
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      update: vi.fn().mockResolvedValue({ id: "v1", status: "published" }),
    },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
  };
  const prisma = {
    nodeContentVersion: { findUnique: vi.fn().mockResolvedValue(version) },
    $transaction: vi.fn().mockImplementation(async (cb: (t: typeof tx) => unknown) => cb(tx)),
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const svc = new VersionsService(prisma as any);
  return { svc, tx, prisma };
}

describe("VersionsService.transition", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("非法转换被拒（published --submit--> ）", async () => {
    const { svc } = makeService(versionRecord("published"));
    await expect(svc.transition("v1", "submit", hqLegal)).rejects.toBeInstanceOf(ConflictException);
  });

  it("firm_editor 无权 approve", async () => {
    const { svc } = makeService(versionRecord("in_review"));
    await expect(svc.transition("v1", "approve", firmNsw)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it("不变量：approve 先归档旧 published，再发布当前版本", async () => {
    const { svc, tx } = makeService(versionRecord("in_review"));
    await svc.transition("v1", "approve", hqLegal);

    // 归档同节点现有 published（排除自身）
    expect(tx.nodeContentVersion.updateMany).toHaveBeenCalledWith({
      where: { nodeId: "n1", status: "published", id: { not: "v1" } },
      data: { status: "archived" },
    });
    // 当前版本转 published
    expect(tx.nodeContentVersion.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "v1" },
        data: expect.objectContaining({ status: "published", reviewerId: "hq1" }),
      }),
    );
    // 落审计
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "content.publish", userId: "hq1" }),
      }),
    );
  });

  it("firm_editor 提交本人法域草稿 → 放行并落审计", async () => {
    const { svc, tx } = makeService(versionRecord("draft", "nsw"));
    await svc.transition("v1", "submit", firmNsw);
    expect(tx.nodeContentVersion.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "in_review" }) }),
    );
    expect(tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ action: "content.submit" }) }),
    );
  });

  it("firm_editor 提交他法域草稿 → 拒绝（越权）", async () => {
    const { svc } = makeService(versionRecord("draft", "ca"));
    await expect(svc.transition("v1", "submit", firmNsw)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
