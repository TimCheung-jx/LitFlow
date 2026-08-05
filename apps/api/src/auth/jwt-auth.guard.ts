import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { TokenVerifier } from "./token-verifier";
import { PrismaService } from "../prisma/prisma.service";
import { IS_PUBLIC } from "./decorators";
import type { AuthenticatedUser } from "./auth.types";

// 验证 Bearer JWT → 解析 sub → 查 DB User → 附 request.user
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly verifier: TokenVerifier,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (isPublic) return true;

    const req = ctx.switchToHttp().getRequest<Request>();
    const token = this.extractToken(req);
    if (!token) throw new UnauthorizedException("缺少 Bearer 令牌");

    const payload = await this.verifier.verify(token);

    const user = await this.prisma.user.findUnique({
      where: { externalId: payload.sub },
      include: { assignments: { include: { jurisdiction: { select: { code: true } } } } },
    });
    if (!user) throw new UnauthorizedException("用户未注册");
    if (!user.active) throw new UnauthorizedException("用户已停用");

    const authUser: AuthenticatedUser = {
      id: user.id,
      email: user.email,
      role: user.role,
      assignedJurisdictions: user.assignments.map((a) => a.jurisdiction.code),
    };
    (req as Request & { user: AuthenticatedUser }).user = authUser;
    return true;
  }

  private extractToken(req: Request): string | null {
    const header = req.headers.authorization;
    if (!header) return null;
    const [scheme, value] = header.split(" ");
    return scheme === "Bearer" && value ? value : null;
  }
}
