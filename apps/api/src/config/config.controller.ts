import { Controller, Put, Post, Param, Body } from "@nestjs/common";
import { ConfigService } from "./config.service";
import { RequirePermission, CurrentUser } from "../auth/decorators";
import { SelfAudited } from "../audit/audit.decorator";
import type { AuthenticatedUser } from "../auth/auth.types";
import type { UpdateReckoningDto, HolidaysDto, UpdateSandboxDto } from "./dto";
import { ok } from "../common/response";

// §7.3 配置维护，hq_legal+（config.maintain）。各写操作自带 rich 审计。
@Controller("jurisdictions")
export class ConfigController {
  constructor(private readonly svc: ConfigService) {}

  @RequirePermission("config.maintain")
  @SelfAudited()
  @Put(":code/reckoning")
  async reckoning(
    @Param("code") code: string,
    @Body() dto: UpdateReckoningDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return ok(await this.svc.updateReckoning(code, dto, user));
  }

  @RequirePermission("config.maintain")
  @SelfAudited()
  @Post(":code/holidays")
  async holidays(
    @Param("code") code: string,
    @Body() dto: HolidaysDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return ok(await this.svc.replaceHolidays(code, dto, user));
  }

  @RequirePermission("config.maintain")
  @SelfAudited()
  @Put(":code/sandbox")
  async sandbox(
    @Param("code") code: string,
    @Body() dto: UpdateSandboxDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return ok(await this.svc.updateSandbox(code, dto, user));
  }
}
