import { SetMetadata } from "@nestjs/common";

// 标记"自行记录审计"的写操作端点（带 rich diff）。
// AuditInterceptor 见此标记则跳过，避免重复落账。
export const SELF_AUDITED = "selfAudited";
export const SelfAudited = () => SetMetadata(SELF_AUDITED, true);
