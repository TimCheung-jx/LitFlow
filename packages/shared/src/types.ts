// 前后端共享类型定义
// 对应 Prisma schema 中的业务实体

export type Reliability = "full" | "caution";
export type FlowCode = "litigation" | "service" | "discovery" | "interim";
export type ContentStatus = "draft" | "in_review" | "published" | "archived";
export type DeadlineRole = "shared" | "plaintiff" | "defendant";
export type DeadlineAnchor = "filing" | "service" | "order";
export type UserRole = "hq_admin" | "hq_legal" | "firm_editor" | "viewer";
export type DeadlineStatus = "over" | "soon" | "ok";

// 节点面板内容（JSONB 字段结构）
export interface PanelContent {
  docs:   string[];
  risks:  string[];
  done:   string[];
  flags:  string[];
  ask:    string[];
  source: string[];
  hq:     string[];
}

export type PanelContentMode =
  | { mode: "shared"; shared: PanelContent }
  | { mode: "roles"; roles: { plaintiff: PanelContent; defendant: PanelContent } };

// 期限（规范化）
export interface DeadlineRecord {
  id:          string;
  role:        DeadlineRole;
  label:       string;
  days:        number | null; // null = 不可自动计算
  fromAnchor:  DeadlineAnchor;
  basis:       string;
  rule:        string;
  displayOrder: number;
}

// 典型耗时
export interface Duration {
  lo:   number;
  hi:   number;
  unit: "周" | "月";
  note: string;
  cum:  string;
}

// 算期引擎输入/输出
export interface ReckoningConfigData {
  shortMax:  number;      // ≤此天数为短期间
  ruleLabel: string;
  holidays:  string[];    // ISO 日期字符串，如 "2026-04-03"
}

export interface DeadlineResult {
  dueISO:   string;          // 到期日 "YYYY-MM-DD"
  daysLeft: number;          // 相对今天（负=已逾期）
  status:   DeadlineStatus;
}
