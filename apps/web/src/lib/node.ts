// 节点内容按视角取值
import type { NodeData, PanelContent, DeadlineRecord, Role } from "../types";

export function panelFor(node: NodeData, role: Role): PanelContent {
  if (node.content.mode === "shared") return node.content.shared;
  return node.content.roles[role];
}

// shared 节点的期限对双方通用；roles 节点按当前视角过滤
export function deadlinesFor(node: NodeData, role: Role): DeadlineRecord[] {
  return node.deadlines
    .filter((d) => d.role === "shared" || d.role === role)
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

export function isSharedView(node: NodeData): boolean {
  return node.content.mode === "shared";
}
