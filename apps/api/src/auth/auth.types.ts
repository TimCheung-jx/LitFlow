import type { UserRole } from "@prisma/client";

// 认证后附在 request 上的用户主体
export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  assignedJurisdictions: string[]; // 法域 code 列表（firm_editor 权限边界用）
}
