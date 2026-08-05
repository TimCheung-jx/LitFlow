import { Injectable, UnauthorizedException } from "@nestjs/common";
import { jwtVerify, createRemoteJWKSet, type JWTPayload } from "jose";

// 托管认证（Auth0 / Cognito）JWT 校验：用 JWKS 验证 RS256 签名 + issuer + audience。
// 配置来自环境变量，密钥不入代码库（规格 §10 安全要求）。
@Injectable()
export class TokenVerifier {
  private jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

  private get config() {
    const issuer = process.env.AUTH_ISSUER;
    const audience = process.env.AUTH_AUDIENCE;
    const jwksUri = process.env.AUTH_JWKS_URI;
    if (!issuer || !audience || !jwksUri) {
      // 启动校验：缺失即报错，绝不静默放行
      throw new Error(
        "认证未配置：需设置 AUTH_ISSUER / AUTH_AUDIENCE / AUTH_JWKS_URI 环境变量",
      );
    }
    return { issuer, audience, jwksUri };
  }

  private getJwks(): ReturnType<typeof createRemoteJWKSet> {
    if (!this.jwks) {
      this.jwks = createRemoteJWKSet(new URL(this.config.jwksUri));
    }
    return this.jwks;
  }

  async verify(token: string): Promise<JWTPayload> {
    const { issuer, audience } = this.config;
    try {
      const { payload } = await jwtVerify(token, this.getJwks(), { issuer, audience });
      if (!payload.sub) throw new Error("token 缺少 sub");
      return payload;
    } catch (err) {
      throw new UnauthorizedException(
        `无效令牌: ${err instanceof Error ? err.message : "verification failed"}`,
      );
    }
  }
}
