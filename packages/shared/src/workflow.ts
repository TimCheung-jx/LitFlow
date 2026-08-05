// 内容工作流状态机（规格 §4.3）—— 纯函数
// 不变量：任一时刻每节点最多一个 published 版本（由 service 层事务保证；本模块判断转换合法性）

import type { ContentStatus } from "./types";

export type WorkflowAction = "submit" | "approve" | "reject" | "revise";

// 合法转换表：from --action--> to
//   submit : draft     → in_review   （提交审核）
//   approve: in_review → published    （批准发布，旧 published 转 archived）
//   reject : in_review → draft        （退回，附审核意见）
//   revise : published → draft        （发起修订，实为新建 draft 版本）
const TRANSITIONS: Record<WorkflowAction, { from: ContentStatus; to: ContentStatus }> = {
  submit: { from: "draft", to: "in_review" },
  approve: { from: "in_review", to: "published" },
  reject: { from: "in_review", to: "draft" },
  revise: { from: "published", to: "draft" },
};

export interface TransitionResult {
  allowed: boolean;
  to?: ContentStatus;
  reason?: string;
}

export function canTransition(from: ContentStatus, action: WorkflowAction): TransitionResult {
  const t = TRANSITIONS[action];
  if (from !== t.from) {
    return { allowed: false, reason: `状态「${from}」不能执行「${action}」（要求「${t.from}」）` };
  }
  return { allowed: true, to: t.to };
}

// 仅草稿可编辑
export function isEditable(status: ContentStatus): boolean {
  return status === "draft";
}

// 仅已发布内容对前台可见
export function isPublic(status: ContentStatus): boolean {
  return status === "published";
}
