import { Module } from "@nestjs/common";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { HealthController } from "./health.controller";
import { JurisdictionsController } from "./jurisdictions/jurisdictions.controller";
import { JurisdictionsService } from "./jurisdictions/jurisdictions.service";
import { NodesController } from "./nodes/nodes.controller";
import { NodesService } from "./nodes/nodes.service";
import { ComputeController } from "./compute/compute.controller";
import { ComputeService } from "./compute/compute.service";
import { VersionsController } from "./versions/versions.controller";
import { VersionsService } from "./versions/versions.service";
import { ConfigController } from "./config/config.controller";
import { ConfigService } from "./config/config.service";
import { AuditModule } from "./audit/audit.module";

@Module({
  imports: [PrismaModule, AuthModule, AuditModule],
  controllers: [
    HealthController,
    JurisdictionsController,
    NodesController,
    ComputeController,
    VersionsController,
    ConfigController,
  ],
  providers: [JurisdictionsService, NodesService, ComputeService, VersionsService, ConfigService],
})
export class AppModule {}
