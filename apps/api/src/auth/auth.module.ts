import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { TokenVerifier } from "./token-verifier";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { PermissionsGuard } from "./permissions.guard";

// 全局守卫顺序：先认证（JwtAuthGuard），后鉴权（PermissionsGuard）
@Module({
  providers: [
    TokenVerifier,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AuthModule {}
