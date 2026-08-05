// 算期引擎 — 纯函数实现
// 规格：docs/LitFlow-技术架构与开发规格.md § 6.2
//
// 规则：
//   1. 起算日不计入（从 start 次日开始）
//   2. days <= shortMax（短期间）：逐日跳过非开庭日，累计 days 个开庭日
//   3. days >  shortMax（长期间）：start + days 个日历日，末日落非开庭日则顺延
//   4. 非开庭日 = 周六 | 周日 | 假日表
//   5. 全程 UTC 日期运算，只比较"日"

import type { ReckoningConfigData, DeadlineResult, DeadlineStatus } from "./types";

// 将 "YYYY-MM-DD" 解析为 UTC 零时的 Date
function parseUTC(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

// Date → "YYYY-MM-DD"（UTC）
function formatUTC(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// 加 N 个日历日（UTC）
function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * 86_400_000);
}

function isWeekend(d: Date): boolean {
  const dow = d.getUTCDay(); // 0=Sun, 6=Sat
  return dow === 0 || dow === 6;
}

function buildHolidaySet(holidays: string[]): Set<string> {
  return new Set(holidays);
}

function isNonCourtDay(d: Date, holidaySet: Set<string>): boolean {
  return isWeekend(d) || holidaySet.has(formatUTC(d));
}

// 顺延到下一个开庭日（若当日已是开庭日则不变）
function rollForward(d: Date, holidaySet: Set<string>): Date {
  let cur = d;
  while (isNonCourtDay(cur, holidaySet)) {
    cur = addDays(cur, 1);
  }
  return cur;
}

/**
 * 计算期限到期日
 *
 * @param startISO   锚点日期 "YYYY-MM-DD"（起算日，本日不计入）
 * @param days       期间天数（≥1）
 * @param config     该法域的算期配置
 * @param today      "今天"，用于计算 daysLeft（默认 UTC 当日；测试可注入）
 */
export function computeDeadline(
  startISO: string,
  days: number,
  config: ReckoningConfigData,
  today?: string,
): DeadlineResult {
  const start = parseUTC(startISO);
  const holidaySet = buildHolidaySet(config.holidays);

  let due: Date;

  if (days <= config.shortMax && config.shortMax > 0) {
    // 短期间：逐日推进，累计 days 个开庭日
    let cur = addDays(start, 1); // 起算日次日
    let counted = 0;
    while (counted < days) {
      if (!isNonCourtDay(cur, holidaySet)) {
        counted++;
        if (counted === days) break;
      }
      cur = addDays(cur, 1);
    }
    due = cur;
  } else {
    // 长期间：日历日 + 末日顺延
    due = rollForward(addDays(start, days), holidaySet);
  }

  const dueISO = formatUTC(due);
  const todayDate = parseUTC(today ?? formatUTC(new Date()));
  const daysLeft = Math.round(
    (due.getTime() - todayDate.getTime()) / 86_400_000,
  );

  let status: DeadlineStatus;
  if (daysLeft < 0) status = "over";
  else if (daysLeft <= 7) status = "soon";
  else status = "ok";

  return { dueISO, daysLeft, status };
}
