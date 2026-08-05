import { Body, Controller, Post, BadRequestException } from "@nestjs/common";
import { ComputeService, ComputeAnchors } from "./compute.service";
import { ok } from "../common/response";

interface ComputeBody {
  jurisdiction?: string;
  anchors?: { filing?: string | null; service?: string | null };
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

@Controller()
export class ComputeController {
  constructor(private readonly svc: ComputeService) {}

  @Post("compute-deadlines")
  async compute(@Body() body: ComputeBody) {
    // 边界校验：拒绝非法输入，不信任外部数据
    if (!body?.jurisdiction || typeof body.jurisdiction !== "string") {
      throw new BadRequestException("缺少 jurisdiction");
    }
    const filing = body.anchors?.filing ?? null;
    const service = body.anchors?.service ?? null;
    for (const [k, v] of [["filing", filing], ["service", service]] as const) {
      if (v !== null && !ISO_DATE.test(v)) {
        throw new BadRequestException(`anchors.${k} 需为 YYYY-MM-DD 或 null`);
      }
    }

    const anchors: ComputeAnchors = { filing, service };
    return ok(await this.svc.compute(body.jurisdiction, anchors));
  }
}
