// 前台数据类型 — 对齐静态 fixture 与规格 §7.1 API 契约

export type Reliability = "full" | "caution";
export type FlowCode = "litigation" | "service" | "discovery" | "interim";
export type Role = "plaintiff" | "defendant";
export type DeadlineRole = "shared" | "plaintiff" | "defendant";
export type DeadlineAnchor = "filing" | "service" | "order";

export interface PanelContent {
  docs: string[];
  risks: string[];
  done: string[];
  flags: string[];
  ask: string[];
  source: string[];
  hq: string[];
}

export type NodeContent =
  | { mode: "shared"; shared: PanelContent }
  | { mode: "roles"; roles: { plaintiff: PanelContent; defendant: PanelContent } };

export interface DeadlineRecord {
  role: DeadlineRole;
  label: string;
  days: number | null;
  fromAnchor: DeadlineAnchor;
  basis: string;
  rule: string;
  displayOrder: number;
}

export interface Duration {
  lo: number;
  hi: number;
  unit: string;
  note: string;
  cum: string;
}

export interface NodeData {
  localKey: string;
  phase: string;
  title: string;
  subtitle: string | null;
  subFlowCode: FlowCode | null;
  displayOrder: number;
  duration: Duration | null;
  content: NodeContent;
  deadlines: DeadlineRecord[];
}

export interface FlowData {
  code: FlowCode;
  label: string;
  displayOrder: number;
  nodes: NodeData[];
}

export interface ReckoningData {
  shortMax: number;
  ruleLabel: string;
  holidays: string[];
}

export interface SandboxStage {
  nodeLocalKey: string;
  label: string;
  fromMonth: number;
  toMonth: number;
  displayOrder: number;
}

export interface SandboxData {
  basis: DeadlineAnchor;
  note: string;
  totalLo: number;
  totalHi: number;
  stages: SandboxStage[];
}

export interface JurisdictionData {
  code: string;
  name: string;
  system: string;
  court: string;
  reliability: Reliability;
  note: string;
  displayOrder: number;
  reckoning: ReckoningData | null;
  sandbox: SandboxData | null;
  flows: FlowData[];
}
