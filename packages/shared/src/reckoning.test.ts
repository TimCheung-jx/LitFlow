// 算期引擎单元测试
// 断言来源：docs/LitFlow-技术架构与开发规格.md § 6.3
// 假日数据来源：litflow-prototype.html（已法律核查）

import { describe, it, expect } from "vitest";
import { computeDeadline } from "./reckoning";
import type { ReckoningConfigData } from "./types";

// ── 假日表（从原型提取）────────────────────────────────────────────
const NSW_HOLIDAYS_2026 = [
  "2026-01-01","2026-01-26","2026-04-03","2026-04-04",
  "2026-04-06","2026-04-25","2026-06-08","2026-10-05",
  "2026-12-25","2026-12-26","2026-12-28",
];

const SG_HOLIDAYS_2026 = [
  "2026-01-01","2026-02-17","2026-02-18","2026-04-03",
  "2026-05-01","2026-05-31","2026-06-01","2026-08-09",
  "2026-08-10","2026-11-08","2026-12-25","2026-03-21",
];

const CA_HOLIDAYS_2026 = [
  "2026-01-01","2026-01-19","2026-02-16","2026-03-31",
  "2026-05-25","2026-06-19","2026-07-03","2026-09-07",
  "2026-11-11","2026-11-26","2026-11-27","2026-12-25",
];

const NY_HOLIDAYS_2026 = [
  "2026-01-01","2026-01-19","2026-02-12","2026-02-16",
  "2026-05-25","2026-06-19","2026-07-03","2026-09-07",
  "2026-10-12","2026-11-11","2026-11-26","2026-12-25",
];

const TH_HOLIDAYS_2026 = [
  "2026-01-01","2026-02-17","2026-04-06","2026-04-13",
  "2026-04-14","2026-04-15","2026-05-01","2026-05-04",
  "2026-06-03","2026-07-28","2026-08-12","2026-10-13",
  "2026-10-23","2026-12-07","2026-12-10","2026-12-31",
];

const VN_HOLIDAYS_2026 = [
  "2026-01-01","2026-02-16","2026-02-17","2026-02-18",
  "2026-02-19","2026-02-20","2026-04-26","2026-04-30",
  "2026-05-01","2026-09-02",
];

// ── 算期配置 ───────────────────────────────────────────────────────
const configs: Record<string, ReckoningConfigData> = {
  nsw: { shortMax: 5, ruleLabel: "UCPR r 1.11",         holidays: NSW_HOLIDAYS_2026 },
  sg:  { shortMax: 6, ruleLabel: "ROC 2021 O.3 r.2",    holidays: SG_HOLIDAYS_2026  },
  ca:  { shortMax: 0, ruleLabel: "CCP 12a",              holidays: CA_HOLIDAYS_2026  },
  ny:  { shortMax: 0, ruleLabel: "CPLR 2103",            holidays: NY_HOLIDAYS_2026  },
  th:  { shortMax: 0, ruleLabel: "泰国 CPC",             holidays: TH_HOLIDAYS_2026  },
  vn:  { shortMax: 0, ruleLabel: "越南 CPC",             holidays: VN_HOLIDAYS_2026  },
};

function due(jx: string, start: string, days: number): string {
  return computeDeadline(start, days, configs[jx]).dueISO;
}

// ── § 6.3 规定的 14 个断言 ─────────────────────────────────────────
describe("算期引擎 — § 6.3 必通断言", () => {

  describe("NSW (shortMax=5)", () => {
    it("28天答辩，无假日干扰", () => {
      expect(due("nsw", "2026-03-02", 28)).toBe("2026-03-30");
    });

    it("28天答辩，末日4-3为耶稣受难日，顺延过复活节到4-7", () => {
      expect(due("nsw", "2026-03-06", 28)).toBe("2026-04-07");
    });

    it("短期间 1天，跳休息日", () => {
      expect(due("nsw", "2026-03-02", 1)).toBe("2026-03-03");
    });

    it("短期间 1天，周五+1天→跳周末到周一", () => {
      expect(due("nsw", "2026-03-06", 1)).toBe("2026-03-09");
    });
  });

  describe("SG (shortMax=6)", () => {
    it("21天答辩，无假日干扰", () => {
      expect(due("sg", "2026-03-02", 21)).toBe("2026-03-23");
    });

    it("21天答辩，末日4-3为耶稣受难日，顺延到4-6周一", () => {
      expect(due("sg", "2026-03-13", 21)).toBe("2026-04-06");
    });

    it("6天属SG短期间，排除休息日", () => {
      expect(due("sg", "2026-03-02", 6)).toBe("2026-03-10");
    });
  });

  describe("CA (shortMax=0，末日顺延)", () => {
    it("30天答辩", () => {
      expect(due("ca", "2026-03-02", 30)).toBe("2026-04-01");
    });

    it("末日5-30周六，顺延到6-1周一", () => {
      expect(due("ca", "2026-04-30", 30)).toBe("2026-06-01");
    });
  });

  describe("NY (shortMax=0)", () => {
    it("20天答辩，末日3-22周日顺延", () => {
      expect(due("ny", "2026-03-02", 20)).toBe("2026-03-23");
    });

    it("30天答辩", () => {
      expect(due("ny", "2026-03-02", 30)).toBe("2026-04-01");
    });
  });

  describe("TH (保守日历日+顺延)", () => {
    it("15天答辩", () => {
      expect(due("th", "2026-03-02", 15)).toBe("2026-03-17");
    });
  });

  describe("VN (保守日历日+顺延)", () => {
    it("15天答辩", () => {
      expect(due("vn", "2026-03-02", 15)).toBe("2026-03-17");
    });
  });
});

// ── 补充：daysLeft / status 逻辑 ──────────────────────────────────
describe("算期引擎 — 状态标记", () => {
  it("到期日早于今天 → over", () => {
    const r = computeDeadline("2020-01-01", 5, configs.ca, "2026-01-01");
    expect(r.status).toBe("over");
    expect(r.daysLeft).toBeLessThan(0);
  });

  it("到期日在7天内 → soon", () => {
    const r = computeDeadline("2026-06-22", 5, configs.ca, "2026-06-28");
    expect(r.status).toBe("soon");
  });

  it("到期日超过7天 → ok", () => {
    const r = computeDeadline("2026-07-01", 30, configs.ca, "2026-06-28");
    expect(r.status).toBe("ok");
  });
});
