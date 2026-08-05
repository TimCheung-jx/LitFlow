import { Controller, Get, Param } from "@nestjs/common";
import { JurisdictionsService } from "./jurisdictions.service";
import { ok } from "../common/response";

@Controller()
export class JurisdictionsController {
  constructor(private readonly svc: JurisdictionsService) {}

  @Get("jurisdictions")
  async list() {
    return ok(await this.svc.list());
  }

  @Get("jurisdictions/:code/flows")
  async flows(@Param("code") code: string) {
    return ok(await this.svc.flows(code));
  }

  @Get("jurisdictions/:code/reckoning")
  async reckoning(@Param("code") code: string) {
    return ok(await this.svc.reckoning(code));
  }

  @Get("jurisdictions/:code/sandbox")
  async sandbox(@Param("code") code: string) {
    return ok(await this.svc.sandbox(code));
  }
}
