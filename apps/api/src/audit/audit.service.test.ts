import { describe, it, expect, vi } from "vitest";
import { AuditService } from "./audit.service";
import type { AuthenticatedUser } from "../auth/auth.types";

function makeService() {
  const findMany = vi.fn().mockReturnValue(Promise.resolve([]));
  const count = vi.fn().mockReturnValue(Promise.resolve(0));
  const prisma = {
    auditLog: { count, findMany },
    $transaction: vi
      .fn()
      .mockImplementation((arr: Promise<unknown>[]) => Promise.all(arr)),
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const svc = new AuditService(prisma as any);
  return { svc, findMany };
}

const hqAdmin: AuthenticatedUser = {
  id: "a1", email: "admin@hq.com", role: "hq_admin", assignedJurisdictions: [],
};
const hqLegal: AuthenticatedUser = {
  id: "l1", email: "legal@hq.com", role: "hq_legal", assignedJurisdictions: [],
};

describe("AuditService.query", () => {
  it("hq_legal 被强制只看本人审计", async () => {
    const { svc, findMany } = makeService();
    await svc.query({ userId: "someoneElse" }, hqLegal);
    const where = findMany.mock.calls[0][0].where;
    expect(where.userId).toBe("l1"); // 忽略传入的 userId，锁定本人
  });

  it("hq_admin 可按任意 userId 过滤", async () => {
    const { svc, findMany } = makeService();
    await svc.query({ userId: "u9" }, hqAdmin);
    expect(findMany.mock.calls[0][0].where.userId).toBe("u9");
  });

  it("分页 limit 上限 200", async () => {
    const { svc, findMany } = makeService();
    await svc.query({ limit: 9999 }, hqAdmin);
    expect(findMany.mock.calls[0][0].take).toBe(200);
  });

  it("按 entityType/entityId 过滤", async () => {
    const { svc, findMany } = makeService();
    await svc.query({ entityType: "NodeContentVersion", entityId: "v1" }, hqAdmin);
    const where = findMany.mock.calls[0][0].where;
    expect(where.entityType).toBe("NodeContentVersion");
    expect(where.entityId).toBe("v1");
  });
});
