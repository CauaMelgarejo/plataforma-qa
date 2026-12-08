BEGIN;

-- CreateEnum
CREATE TYPE "ExecutionState" AS ENUM ('RUNNING', 'PAUSED', 'FINISHED', 'CANCELED');

-- CreateEnum
CREATE TYPE "ExecutionResult" AS ENUM ('PENDING', 'APPROVED', 'FAILED', 'BLOCKED');

-- CreateTable
CREATE TABLE "TestExecution" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "projectId" UUID NOT NULL,
    "caseId" UUID NOT NULL,
    "itemId" UUID,
    "suiteId" UUID,
    "actorId" UUID NOT NULL,
    "assigneeId" UUID NOT NULL,
    "requestId" UUID NOT NULL,
    "state" "ExecutionState" NOT NULL DEFAULT 'RUNNING',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "snapshot" JSONB NOT NULL,
    "calculatedResult" "ExecutionResult" NOT NULL DEFAULT 'PENDING',
    "finalResult" "ExecutionResult",
    "notes" TEXT NOT NULL DEFAULT '',
    "idleMinutes" INTEGER DEFAULT 15,
    "adjustmentSeconds" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMPTZ(3) NOT NULL,
    "lastActivityAt" TIMESTAMPTZ(3) NOT NULL,
    "finishedAt" TIMESTAMPTZ(3),

    CONSTRAINT "TestExecution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestExecutionStep" (
    "executionId" UUID NOT NULL,
    "stepId" UUID NOT NULL,
    "result" "ExecutionResult" NOT NULL DEFAULT 'PENDING',
    "actual" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "TestExecutionStep_pkey" PRIMARY KEY ("executionId","stepId")
);

-- CreateTable
CREATE TABLE "TestExecutionInterval" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "executionId" UUID NOT NULL,
    "actorId" UUID NOT NULL,
    "startedAt" TIMESTAMPTZ(3) NOT NULL,
    "endedAt" TIMESTAMPTZ(3),

    CONSTRAINT "TestExecutionInterval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestExecutionEvent" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "executionId" UUID NOT NULL,
    "actorId" UUID NOT NULL,
    "action" VARCHAR(50) NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL,
    "metadata" JSONB NOT NULL,

    CONSTRAINT "TestExecutionEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TestExecution_projectId_startedAt_id_idx" ON "TestExecution"("projectId", "startedAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "TestExecution_itemId_finishedAt_id_idx" ON "TestExecution"("itemId", "finishedAt" DESC, "id" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "TestExecution_actorId_requestId_key" ON "TestExecution"("actorId", "requestId");

-- CreateIndex
CREATE INDEX "TestExecutionInterval_executionId_startedAt_idx" ON "TestExecutionInterval"("executionId", "startedAt");

-- CreateIndex
CREATE INDEX "TestExecutionEvent_executionId_occurredAt_id_idx" ON "TestExecutionEvent"("executionId", "occurredAt", "id");

-- CreateIndex
CREATE UNIQUE INDEX "TestPlanItem_projectId_caseId_id_key" ON "TestPlanItem"("projectId", "caseId", "id");

-- AddForeignKey
ALTER TABLE "TestExecution" ADD CONSTRAINT "TestExecution_projectId_caseId_fkey" FOREIGN KEY ("projectId", "caseId") REFERENCES "TestCase"("projectId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestExecution" ADD CONSTRAINT "TestExecution_projectId_caseId_itemId_fkey" FOREIGN KEY ("projectId", "caseId", "itemId") REFERENCES "TestPlanItem"("projectId", "caseId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestExecution" ADD CONSTRAINT "TestExecution_suiteId_itemId_fkey" FOREIGN KEY ("suiteId", "itemId") REFERENCES "TestSuiteItem"("suiteId", "itemId") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestExecution" ADD CONSTRAINT "TestExecution_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestExecution" ADD CONSTRAINT "TestExecution_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestExecutionStep" ADD CONSTRAINT "TestExecutionStep_executionId_fkey" FOREIGN KEY ("executionId") REFERENCES "TestExecution"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestExecutionInterval" ADD CONSTRAINT "TestExecutionInterval_executionId_fkey" FOREIGN KEY ("executionId") REFERENCES "TestExecution"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestExecutionInterval" ADD CONSTRAINT "TestExecutionInterval_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestExecutionEvent" ADD CONSTRAINT "TestExecutionEvent_executionId_fkey" FOREIGN KEY ("executionId") REFERENCES "TestExecution"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestExecutionEvent" ADD CONSTRAINT "TestExecutionEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- One open planned attempt per item and one clock per QA across all projects.
CREATE UNIQUE INDEX "TestExecution_open_item_key" ON "TestExecution" ("itemId")
  WHERE "itemId" IS NOT NULL AND "state" IN ('RUNNING', 'PAUSED');
CREATE UNIQUE INDEX "TestExecutionInterval_open_actor_key" ON "TestExecutionInterval" ("actorId")
  WHERE "endedAt" IS NULL;
CREATE UNIQUE INDEX "TestExecutionInterval_open_attempt_key" ON "TestExecutionInterval" ("executionId")
  WHERE "endedAt" IS NULL;

ALTER TABLE "TestExecution" ADD CONSTRAINT "TestExecution_terminal_state" CHECK (
  ("state" IN ('FINISHED', 'CANCELED')) = ("finishedAt" IS NOT NULL)
  AND ("state" = 'FINISHED') = ("finalResult" IS NOT NULL)
);
ALTER TABLE "TestExecution" ADD CONSTRAINT "TestExecution_scope_and_clock" CHECK (
  ("suiteId" IS NULL OR "itemId" IS NOT NULL)
  AND "lastActivityAt" >= "startedAt"
  AND ("finishedAt" IS NULL OR "finishedAt" >= "startedAt")
  AND ("idleMinutes" IS NULL OR "idleMinutes" BETWEEN 1 AND 1440)
);
ALTER TABLE "TestExecutionInterval" ADD CONSTRAINT "TestExecutionInterval_ordered" CHECK (
  "endedAt" IS NULL OR "endedAt" >= "startedAt"
);
ALTER TABLE "TestExecutionStep" ADD CONSTRAINT "TestExecutionStep_failure_actual" CHECK (
  "result" <> 'FAILED' OR btrim("actual") <> ''
);

CREATE FUNCTION "protect_execution_snapshot"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (OLD."snapshot", OLD."projectId", OLD."caseId", OLD."itemId", OLD."suiteId", OLD."actorId", OLD."requestId", OLD."startedAt")
      IS DISTINCT FROM
     (NEW."snapshot", NEW."projectId", NEW."caseId", NEW."itemId", NEW."suiteId", NEW."actorId", NEW."requestId", NEW."startedAt") THEN
    RAISE EXCEPTION 'Execution context is immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "TestExecution_snapshot_immutable" BEFORE UPDATE ON "TestExecution"
  FOR EACH ROW EXECUTE FUNCTION "protect_execution_snapshot"();

COMMIT;

