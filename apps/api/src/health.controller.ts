import { Controller, Get } from "@nestjs/common";
import { Public } from "./auth/decorators";
import { ok } from "./common/response";

@Controller("health")
export class HealthController {
  @Public()
  @Get()
  check() {
    return ok({ status: "ok", time: new Date().toISOString() });
  }
}
