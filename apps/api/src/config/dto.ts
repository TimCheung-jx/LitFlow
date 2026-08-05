import type { DeadlineAnchor } from "@prisma/client";

export interface UpdateReckoningDto {
  shortMax?: number;
  ruleLabel?: string;
}

export interface HolidaysDto {
  year: number;
  dates: string[]; // YYYY-MM-DD
}

export interface SandboxStageInput {
  nodeLocalKey: string;
  label: string;
  fromMonth: number;
  toMonth: number;
}

export interface UpdateSandboxDto {
  basis?: DeadlineAnchor;
  note?: string;
  totalLo?: number;
  totalHi?: number;
  stages?: SandboxStageInput[];
}
