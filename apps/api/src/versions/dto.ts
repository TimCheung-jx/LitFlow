// 内容版本编辑 DTO（边界校验在 controller 做）
import type { DeadlineRole, DeadlineAnchor } from "@prisma/client";

export interface DeadlineInput {
  role: DeadlineRole;
  label: string;
  days: number | null;
  fromAnchor: DeadlineAnchor;
  basis: string;
  rule: string;
  displayOrder?: number;
}

export interface UpdateDraftDto {
  panelContent?: unknown; // PanelContentMode JSON
  duration?: unknown | null;
  deadlines?: DeadlineInput[];
}

export interface RejectDto {
  reviewNote: string;
}
