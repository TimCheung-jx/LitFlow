import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  BadRequestException,
} from "@nestjs/common";
import { VersionsService } from "./versions.service";
import { RequirePermission, CurrentUser } from "../auth/decorators";
import { SelfAudited } from "../audit/audit.decorator";
import type { AuthenticatedUser } from "../auth/auth.types";
import type { UpdateDraftDto, RejectDto } from "./dto";
import { ok } from "../common/response";

// §7.2 内容工作流接口。
// 法域归属（firm_editor 限本人法域）由 service 据 DB 上下文权威裁决；
// approve/reject 为法域无关的审核动作，额外用 guard 做 hq 级门槛。
@SelfAudited()
@Controller()
export class VersionsController {
  constructor(private readonly svc: VersionsService) {}

  @Post("nodes/:id/versions")
  async create(@Param("id") nodeId: string, @CurrentUser() user: AuthenticatedUser) {
    return ok(await this.svc.createDraft(nodeId, user));
  }

  @Put("versions/:id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateDraftDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return ok(await this.svc.updateDraft(id, dto, user));
  }

  @Post("versions/:id/submit")
  async submit(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return ok(await this.svc.transition(id, "submit", user));
  }

  @RequirePermission("content.approve")
  @Post("versions/:id/approve")
  async approve(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return ok(await this.svc.transition(id, "approve", user));
  }

  @RequirePermission("content.approve")
  @Post("versions/:id/reject")
  async reject(
    @Param("id") id: string,
    @Body() dto: RejectDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!dto?.reviewNote || typeof dto.reviewNote !== "string") {
      throw new BadRequestException("退回需附 reviewNote");
    }
    return ok(await this.svc.transition(id, "reject", user, dto.reviewNote));
  }

  @Get("nodes/:id/versions")
  async history(@Param("id") nodeId: string, @CurrentUser() user: AuthenticatedUser) {
    return ok(await this.svc.listVersions(nodeId, user));
  }

  @Get("versions/:id")
  async detail(@Param("id") id: string, @CurrentUser() user: AuthenticatedUser) {
    return ok(await this.svc.getVersion(id, user));
  }
}
