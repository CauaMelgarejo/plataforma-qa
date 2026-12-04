BEGIN;

-- CreateEnum
CREATE TYPE "CaseFormat" AS ENUM ('TRADITIONAL', 'BDD');

-- CreateEnum
CREATE TYPE "CaseState" AS ENUM ('DRAFT', 'APPROVED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "CaseKeyword" AS ENUM ('GIVEN', 'WHEN', 'THEN', 'AND', 'BUT');

-- AlterEnum
ALTER TYPE "ProjectSequenceKind" ADD VALUE 'CASE';

-- CreateTable
CREATE TABLE "CaseClassification" (
    "projectId" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "label" VARCHAR(120) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "CaseClassification_pkey" PRIMARY KEY ("projectId","code")
);

-- CreateTable
CREATE TABLE "CaseComplexity" (
    "projectId" UUID NOT NULL,
    "value" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "CaseComplexity_pkey" PRIMARY KEY ("projectId","value")
);

-- CreateTable
CREATE TABLE "TestCase" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "projectId" UUID NOT NULL,
    "moduleId" UUID,
    "serial" BIGINT NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "description" TEXT NOT NULL,
    "format" "CaseFormat" NOT NULL,
    "classificationCode" VARCHAR(40) NOT NULL,
    "classificationLabel" VARCHAR(120) NOT NULL,
    "priority" "RequirementPriority" NOT NULL DEFAULT 'MEDIA',
    "complexity" INTEGER NOT NULL DEFAULT 1,
    "preconditions" TEXT,
    "responsibleId" UUID,
    "testData" TEXT,
    "state" "CaseState" NOT NULL DEFAULT 'DRAFT',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TestCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestCaseStep" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "testCaseId" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "action" TEXT,
    "expected" TEXT,
    "keyword" "CaseKeyword",
    "text" TEXT,

    CONSTRAINT "TestCaseStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestCaseRequirement" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "projectId" UUID NOT NULL,
    "testCaseId" UUID NOT NULL,
    "requirementId" UUID NOT NULL,
    "linkedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "linkedById" UUID NOT NULL,
    "unlinkedAt" TIMESTAMPTZ(3),
    "unlinkedById" UUID,

    CONSTRAINT "TestCaseRequirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestCaseHistory" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "testCaseId" UUID NOT NULL,
    "revision" INTEGER NOT NULL,
    "actorId" UUID NOT NULL,
    "event" VARCHAR(40) NOT NULL,
    "changes" JSONB NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "correlationId" UUID NOT NULL,

    CONSTRAINT "TestCaseHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TestCase_projectId_state_serial_id_idx" ON "TestCase"("projectId", "state", "serial", "id");

-- CreateIndex
CREATE INDEX "TestCase_projectId_moduleId_state_serial_idx" ON "TestCase"("projectId", "moduleId", "state", "serial");

-- CreateIndex
CREATE UNIQUE INDEX "TestCase_projectId_id_key" ON "TestCase"("projectId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "TestCase_projectId_serial_key" ON "TestCase"("projectId", "serial");

-- CreateIndex
CREATE UNIQUE INDEX "TestCaseStep_testCaseId_position_key" ON "TestCaseStep"("testCaseId", "position");

-- CreateIndex
CREATE INDEX "TestCaseRequirement_by_case" ON "TestCaseRequirement"("projectId", "testCaseId", "unlinkedAt", "id");

-- CreateIndex
CREATE INDEX "TestCaseRequirement_by_requirement" ON "TestCaseRequirement"("projectId", "requirementId", "unlinkedAt", "id");

-- CreateIndex
CREATE INDEX "TestCaseHistory_correlationId_idx" ON "TestCaseHistory"("correlationId");

-- CreateIndex
CREATE UNIQUE INDEX "TestCaseHistory_testCaseId_revision_key" ON "TestCaseHistory"("testCaseId", "revision");

-- AddForeignKey
ALTER TABLE "CaseClassification" ADD CONSTRAINT "CaseClassification_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "CaseComplexity" ADD CONSTRAINT "CaseComplexity_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestCase" ADD CONSTRAINT "TestCase_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestCase" ADD CONSTRAINT "TestCase_same_project_module" FOREIGN KEY ("projectId", "moduleId") REFERENCES "ProjectModule"("projectId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestCase" ADD CONSTRAINT "TestCase_responsibleId_fkey" FOREIGN KEY ("responsibleId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestCase" ADD CONSTRAINT "TestCase_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestCase" ADD CONSTRAINT "TestCase_projectId_classificationCode_fkey" FOREIGN KEY ("projectId", "classificationCode") REFERENCES "CaseClassification"("projectId", "code") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestCase" ADD CONSTRAINT "TestCase_projectId_complexity_fkey" FOREIGN KEY ("projectId", "complexity") REFERENCES "CaseComplexity"("projectId", "value") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestCaseStep" ADD CONSTRAINT "TestCaseStep_testCaseId_fkey" FOREIGN KEY ("testCaseId") REFERENCES "TestCase"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestCaseRequirement" ADD CONSTRAINT "TestCaseRequirement_same_project_case" FOREIGN KEY ("projectId", "testCaseId") REFERENCES "TestCase"("projectId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestCaseRequirement" ADD CONSTRAINT "TestCaseRequirement_same_project_requirement" FOREIGN KEY ("projectId", "requirementId") REFERENCES "Requirement"("projectId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestCaseRequirement" ADD CONSTRAINT "TestCaseRequirement_linkedById_fkey" FOREIGN KEY ("linkedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestCaseRequirement" ADD CONSTRAINT "TestCaseRequirement_unlinkedById_fkey" FOREIGN KEY ("unlinkedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestCaseHistory" ADD CONSTRAINT "TestCaseHistory_testCaseId_fkey" FOREIGN KEY ("testCaseId") REFERENCES "TestCase"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TestCaseHistory" ADD CONSTRAINT "TestCaseHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "CaseClassification"
  ADD CONSTRAINT "CaseClassification_code_format"
  CHECK ("code" ~ '^[A-Z][A-Z0-9_-]{0,39}$'),
  ADD CONSTRAINT "CaseClassification_nonblank_label" CHECK (btrim("label") <> '');
ALTER TABLE "CaseComplexity"
  ADD CONSTRAINT "CaseComplexity_value_range" CHECK ("value" BETWEEN 1 AND 32767),
  ADD CONSTRAINT "CaseComplexity_default_active" CHECK ("value" <> 1 OR "active");
ALTER TABLE "TestCase"
  ADD CONSTRAINT "TestCase_positive_numbers" CHECK ("revision" > 0 AND "serial" > 0),
  ADD CONSTRAINT "TestCase_description_fields" CHECK (
    btrim("title") <> '' AND btrim("description") <> '' AND btrim("classificationLabel") <> ''
  );
ALTER TABLE "TestCaseStep"
  ADD CONSTRAINT "TestCaseStep_positive_position" CHECK ("position" > 0),
  ADD CONSTRAINT "TestCaseStep_format_shape" CHECK (
    ("keyword" IS NULL AND "text" IS NULL)
    OR ("action" IS NULL AND "expected" IS NULL)
  );
ALTER TABLE "TestCaseRequirement"
  ADD CONSTRAINT "TestCaseRequirement_unlink_pair"
  CHECK (("unlinkedAt" IS NULL) = ("unlinkedById" IS NULL)),
  ADD CONSTRAINT "TestCaseRequirement_chronology" CHECK ("unlinkedAt" >= "linkedAt");
ALTER TABLE "TestCaseHistory"
  ADD CONSTRAINT "TestCaseHistory_shape"
  CHECK ("revision" > 0 AND jsonb_typeof("changes") = 'object');

CREATE UNIQUE INDEX "TestCaseRequirement_active_pair"
  ON "TestCaseRequirement" ("projectId", "testCaseId", "requirementId")
  WHERE "unlinkedAt" IS NULL;

CREATE FUNCTION case_seed_project_catalog(project_id UUID) RETURNS void
LANGUAGE sql SET search_path = pg_catalog, public AS $$
  INSERT INTO public."CaseClassification" ("projectId", "code", "label")
    SELECT project_id, options.code, options.label
    FROM (VALUES
      ('FUNCTIONAL', 'Funcional'),
      ('INTEGRATION', 'Integração'),
      ('REGRESSION', 'Regressão'),
      ('USABILITY', 'Usabilidade'),
      ('PERFORMANCE', 'Performance'),
      ('SECURITY', 'Segurança'),
      ('OTHER', 'Outra')
    ) AS options(code, label)
    ON CONFLICT ("projectId", "code") DO NOTHING;
  INSERT INTO public."CaseComplexity" ("projectId", "value")
    SELECT project_id, options.value
    FROM (VALUES (1), (2), (3), (5), (8)) AS options(value)
    ON CONFLICT ("projectId", "value") DO NOTHING;
$$;

SELECT case_seed_project_catalog("id") FROM "Project";

CREATE FUNCTION case_seed_new_project_catalog() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  PERFORM public.case_seed_project_catalog(NEW."id");
  RETURN NEW;
END;
$$;
CREATE TRIGGER "Project_seed_case_catalog"
  AFTER INSERT ON "Project"
  FOR EACH ROW EXECUTE FUNCTION case_seed_new_project_catalog();

CREATE FUNCTION case_keep_identity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."id" IS DISTINCT FROM OLD."id"
    OR NEW."projectId" IS DISTINCT FROM OLD."projectId"
    OR NEW."serial" IS DISTINCT FROM OLD."serial" THEN
    RAISE EXCEPTION 'Identificador do cenário é imutável' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "TestCase_immutable_identifier"
  BEFORE UPDATE OF "id", "projectId", "serial" ON "TestCase"
  FOR EACH ROW EXECUTE FUNCTION case_keep_identity();
CREATE TRIGGER "TestCase_retain_record"
  BEFORE DELETE ON "TestCase"
  FOR EACH ROW EXECUTE FUNCTION prj_reject_history_change();
CREATE TRIGGER "TestCaseHistory_append_only"
  BEFORE UPDATE OR DELETE ON "TestCaseHistory"
  FOR EACH ROW EXECUTE FUNCTION prj_reject_history_change();

CREATE FUNCTION case_keep_requirement_link_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."unlinkedAt" IS NOT NULL OR NEW."unlinkedAt" IS NULL
    OR (NEW."id", NEW."projectId", NEW."testCaseId", NEW."requirementId", NEW."linkedAt", NEW."linkedById")
      IS DISTINCT FROM
      (OLD."id", OLD."projectId", OLD."testCaseId", OLD."requirementId", OLD."linkedAt", OLD."linkedById") THEN
    RAISE EXCEPTION 'Vínculo histórico do cenário é imutável' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "TestCaseRequirement_unlink_only"
  BEFORE UPDATE ON "TestCaseRequirement"
  FOR EACH ROW EXECUTE FUNCTION case_keep_requirement_link_history();
CREATE TRIGGER "TestCaseRequirement_retain_record"
  BEFORE DELETE ON "TestCaseRequirement"
  FOR EACH ROW EXECUTE FUNCTION prj_reject_history_change();

COMMIT;

