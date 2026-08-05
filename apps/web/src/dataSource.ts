// 数据访问层 —— 当前从静态 fixture 读取。
// 函数签名即规格 §7.1 的 API 契约：DB 就绪后把函数体换成 fetch 即可，调用方无需改动。

import raw from "./data/litflow.json";
import type { JurisdictionData, FlowData, NodeData } from "./types";

const DATA = raw as unknown as { jurisdictions: JurisdictionData[] };

const FLOW_ORDER: FlowData["code"][] = ["litigation", "service", "discovery", "interim"];

// GET /jurisdictions
export function getJurisdictions(): JurisdictionData[] {
  return [...DATA.jurisdictions].sort((a, b) => a.displayOrder - b.displayOrder);
}

export function getJurisdiction(code: string): JurisdictionData | undefined {
  return DATA.jurisdictions.find((j) => j.code === code);
}

// 法域的第一个有内容的流程
export function firstFlowCode(j: JurisdictionData): FlowData["code"] | null {
  const present = new Set(j.flows.map((f) => f.code));
  return FLOW_ORDER.find((c) => present.has(c)) ?? j.flows[0]?.code ?? null;
}

export function getFlow(j: JurisdictionData, code: string): FlowData | undefined {
  return j.flows.find((f) => f.code === code);
}

export function getNode(flow: FlowData, localKey: string): NodeData | undefined {
  return flow.nodes.find((n) => n.localKey === localKey);
}

export { FLOW_ORDER };
