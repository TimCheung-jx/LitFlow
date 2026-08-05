import { Controller, Get, Param } from "@nestjs/common";
import { NodesService } from "./nodes.service";
import { ok } from "../common/response";

@Controller("nodes")
export class NodesController {
  constructor(private readonly svc: NodesService) {}

  @Get(":id/content")
  async content(@Param("id") id: string) {
    return ok(await this.svc.content(id));
  }
}
