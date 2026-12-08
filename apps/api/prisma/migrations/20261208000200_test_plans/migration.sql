BEGIN;

-- CreateEnum
CREATE TYPE "TestPlanState" AS ENUM ('DRAFT', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "TestPlan" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "projectId" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "state" "TestPlanState" NOT NULL DEFAULT 'DRAFT',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "archivedAt" TIMESTAMPTZ(3),

    CONSTRAINT "TestPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestPlanCycle" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "projectId" UUID NOT NULL,
    "planId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TestPlanCycle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestSuite" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "projectId" UUID NOT NULL,
    "planId" UUID NOT NULL,
    "parentId" UUID,
    "name" VARCHAR(120) NOT NULL,
    "position" INTEGER NOT NULL,
    "archivedAt" TIMESTAMPTZ(3),

    CONSTRAINT "TestSuite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestPlanItem" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "projectId" UUID NOT NULL,
    "planId" UUID NOT NULL,
    "cycleId" UUID NOT NULL,
    "caseId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TestPlanItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestSuiteItem" (
    "projectId" UUID NOT NULL,
    "planId" UUID NOT NULL,
    "suiteId" UUID NOT NULL,
    "itemId" UUID NOT NULL,
    "linkedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMPTZ(3),

    CONSTRAINT "TestSuiteItem_pkey" PRIMARY KEY ("suiteId","itemId")
);

-- CreateIndex
CREATE INDEX "TestPlan_projectId_name_id_idx" ON "TestPlan"("projectId", "name", "id");

-- CreateIndex
CREATE UNIQUE INDEX "TestPlan_projectId_id_key" ON "TestPlan"("projectId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "TestPlanCycle_projectId_planId_id_key" ON "TestPlanCycle"("projectId", "planId", "id");

-- CreateIndex
CREATE INDEX "TestSuite_projectId_planId_parentId_archivedAt_position_idx" ON "TestSuite"("projectId", "planId", "parentId", "archivedAt", "position");

-- CreateIndex
CREATE UNIQUE INDEX "TestSuite_projectId_planId_id_key" ON "TestSuite"("projectId", "planId", "id");

-- CreateIndex
CREATE INDEX "TestPlanItem_projectId_caseId_idx" ON "TestPlanItem"("projectId", "caseId");

-- CreateIndex
CREATE UNIQUE INDEX "TestPlanItem_cycleId_caseId_key" ON "TestPlanItem"("cycleId", "caseId");

-- CreateIndex
CREATE UNIQUE INDEX "TestPlanItem_projectId_planId_id_key" ON "TestPlanItem"("projectId", "planId", "id");

-- CreateIndex
CREATE INDEX "TestSuiteItem_projectId_planId_suiteId_endedAt_idx" ON "TestSuiteItem"("projectId", "planId", "suiteId", "endedAt");

-- CreateIndex
CREATE INDEX "TestSuiteItem_itemId_endedAt_idx" ON "TestSuiteItem"("itemId", "endedAt");

-- AddForeignKey
ALTER TABLE "TestPlan" ADD CONSTRAINT "TestPlan_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestPlanCycle" ADD CONSTRAINT "TestPlanCycle_projectId_planId_fkey" FOREIGN KEY ("projectId", "planId") REFERENCES "TestPlan"("projectId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestSuite" ADD CONSTRAINT "TestSuite_projectId_planId_fkey" FOREIGN KEY ("projectId", "planId") REFERENCES "TestPlan"("projectId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestSuite" ADD CONSTRAINT "TestSuite_projectId_planId_parentId_fkey" FOREIGN KEY ("projectId", "planId", "parentId") REFERENCES "TestSuite"("projectId", "planId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestPlanItem" ADD CONSTRAINT "TestPlanItem_projectId_planId_cycleId_fkey" FOREIGN KEY ("projectId", "planId", "cycleId") REFERENCES "TestPlanCycle"("projectId", "planId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestPlanItem" ADD CONSTRAINT "TestPlanItem_projectId_caseId_fkey" FOREIGN KEY ("projectId", "caseId") REFERENCES "TestCase"("projectId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestSuiteItem" ADD CONSTRAINT "TestSuiteItem_projectId_planId_suiteId_fkey" FOREIGN KEY ("projectId", "planId", "suiteId") REFERENCES "TestSuite"("projectId", "planId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestSuiteItem" ADD CONSTRAINT "TestSuiteItem_projectId_planId_itemId_fkey" FOREIGN KEY ("projectId", "planId", "itemId") REFERENCES "TestPlanItem"("projectId", "planId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "TestPlan" ADD CONSTRAINT "TestPlan_archive_state" CHECK (("state" = 'ARCHIVED') = ("archivedAt" IS NOT NULL));
ALTER TABLE "TestSuite" ADD CONSTRAINT "TestSuite_position_nonnegative" CHECK ("position" >= 0);
ALTER TABLE "TestSuite" ADD CONSTRAINT "TestSuite_parent_not_self" CHECK ("parentId" IS DISTINCT FROM "id");

COMMIT;

