-- CreateEnum
CREATE TYPE "Reliability" AS ENUM ('full', 'caution');

-- CreateEnum
CREATE TYPE "FlowCode" AS ENUM ('litigation', 'service', 'discovery', 'interim');

-- CreateEnum
CREATE TYPE "ContentStatus" AS ENUM ('draft', 'in_review', 'published', 'archived');

-- CreateEnum
CREATE TYPE "DeadlineRole" AS ENUM ('shared', 'plaintiff', 'defendant');

-- CreateEnum
CREATE TYPE "DeadlineAnchor" AS ENUM ('filing', 'service', 'order');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('hq_admin', 'hq_legal', 'firm_editor', 'viewer');

-- CreateTable
CREATE TABLE "Jurisdiction" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "system" TEXT NOT NULL,
    "court" TEXT NOT NULL,
    "reliability" "Reliability" NOT NULL DEFAULT 'full',
    "note" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Jurisdiction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Flow" (
    "id" TEXT NOT NULL,
    "jurisdictionId" TEXT NOT NULL,
    "code" "FlowCode" NOT NULL,
    "label" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Flow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Node" (
    "id" TEXT NOT NULL,
    "flowId" TEXT NOT NULL,
    "localKey" TEXT NOT NULL,
    "phase" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "subFlowCode" "FlowCode",
    "displayOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Node_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NodeContentVersion" (
    "id" TEXT NOT NULL,
    "nodeId" TEXT NOT NULL,
    "versionNo" INTEGER NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'draft',
    "panelContent" JSONB NOT NULL,
    "duration" JSONB,
    "authorId" TEXT NOT NULL,
    "reviewerId" TEXT,
    "reviewNote" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NodeContentVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Deadline" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "role" "DeadlineRole" NOT NULL DEFAULT 'shared',
    "label" TEXT NOT NULL,
    "days" INTEGER,
    "fromAnchor" "DeadlineAnchor" NOT NULL,
    "basis" TEXT NOT NULL,
    "rule" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Deadline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReckoningConfig" (
    "id" TEXT NOT NULL,
    "jurisdictionId" TEXT NOT NULL,
    "shortMax" INTEGER NOT NULL DEFAULT 0,
    "ruleLabel" TEXT NOT NULL,

    CONSTRAINT "ReckoningConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Holiday" (
    "id" TEXT NOT NULL,
    "configId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "year" INTEGER NOT NULL,
    "label" TEXT,

    CONSTRAINT "Holiday_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SandboxConfig" (
    "id" TEXT NOT NULL,
    "jurisdictionId" TEXT NOT NULL,
    "basis" "DeadlineAnchor" NOT NULL DEFAULT 'service',
    "note" TEXT NOT NULL,
    "totalLo" INTEGER NOT NULL,
    "totalHi" INTEGER NOT NULL,

    CONSTRAINT "SandboxConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SandboxStage" (
    "id" TEXT NOT NULL,
    "sandboxId" TEXT NOT NULL,
    "nodeLocalKey" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "fromMonth" INTEGER NOT NULL,
    "toMonth" INTEGER NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SandboxStage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "externalId" TEXT,
    "role" "UserRole" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JurisdictionAssignment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "jurisdictionId" TEXT NOT NULL,

    CONSTRAINT "JurisdictionAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "diff" JSONB,
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Jurisdiction_code_key" ON "Jurisdiction"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Flow_jurisdictionId_code_key" ON "Flow"("jurisdictionId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "Node_flowId_localKey_key" ON "Node"("flowId", "localKey");

-- CreateIndex
CREATE INDEX "NodeContentVersion_nodeId_status_idx" ON "NodeContentVersion"("nodeId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "NodeContentVersion_nodeId_versionNo_key" ON "NodeContentVersion"("nodeId", "versionNo");

-- CreateIndex
CREATE INDEX "Deadline_versionId_idx" ON "Deadline"("versionId");

-- CreateIndex
CREATE UNIQUE INDEX "ReckoningConfig_jurisdictionId_key" ON "ReckoningConfig"("jurisdictionId");

-- CreateIndex
CREATE INDEX "Holiday_configId_year_idx" ON "Holiday"("configId", "year");

-- CreateIndex
CREATE UNIQUE INDEX "SandboxConfig_jurisdictionId_key" ON "SandboxConfig"("jurisdictionId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_externalId_key" ON "User"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "JurisdictionAssignment_userId_jurisdictionId_key" ON "JurisdictionAssignment"("userId", "jurisdictionId");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "Flow" ADD CONSTRAINT "Flow_jurisdictionId_fkey" FOREIGN KEY ("jurisdictionId") REFERENCES "Jurisdiction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Node" ADD CONSTRAINT "Node_flowId_fkey" FOREIGN KEY ("flowId") REFERENCES "Flow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NodeContentVersion" ADD CONSTRAINT "NodeContentVersion_nodeId_fkey" FOREIGN KEY ("nodeId") REFERENCES "Node"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NodeContentVersion" ADD CONSTRAINT "NodeContentVersion_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NodeContentVersion" ADD CONSTRAINT "NodeContentVersion_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deadline" ADD CONSTRAINT "Deadline_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "NodeContentVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReckoningConfig" ADD CONSTRAINT "ReckoningConfig_jurisdictionId_fkey" FOREIGN KEY ("jurisdictionId") REFERENCES "Jurisdiction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Holiday" ADD CONSTRAINT "Holiday_configId_fkey" FOREIGN KEY ("configId") REFERENCES "ReckoningConfig"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SandboxConfig" ADD CONSTRAINT "SandboxConfig_jurisdictionId_fkey" FOREIGN KEY ("jurisdictionId") REFERENCES "Jurisdiction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SandboxStage" ADD CONSTRAINT "SandboxStage_sandboxId_fkey" FOREIGN KEY ("sandboxId") REFERENCES "SandboxConfig"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JurisdictionAssignment" ADD CONSTRAINT "JurisdictionAssignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JurisdictionAssignment" ADD CONSTRAINT "JurisdictionAssignment_jurisdictionId_fkey" FOREIGN KEY ("jurisdictionId") REFERENCES "Jurisdiction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
