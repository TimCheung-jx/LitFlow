// 阶段 → 颜色类（沿用原型 PHASE_COLORS）

const PHASE_COLORS: Record<string, string> = {
  起诉阶段: "blue", 答辩阶段: "blue", 证据阶段: "teal", 审前阶段: "teal",
  审判阶段: "purple", 判决后: "purple", 境内送达: "coral", 跨国送达: "coral",
  申请: "teal", 履行: "teal", 紧急: "amber", 财产: "amber",
};

export function phaseColorClass(phase: string): string {
  return "nc-" + (PHASE_COLORS[phase] ?? "gray");
}
