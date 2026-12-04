BEGIN;

-- CreateEnum
CREATE TYPE "RequirementPriority" AS ENUM ('BAIXA', 'MEDIA', 'ALTA', 'CRITICA');

-- CreateEnum
CREATE TYPE "ProjectSequenceKind" AS ENUM ('MODULE', 'REQUIREMENT');

-- CreateTable
CREATE TABLE "Project" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" VARCHAR(16) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "nameKey" TEXT NOT NULL,
    "description" TEXT,
    "primaryOwnerId" UUID NOT NULL,
    "color" VARCHAR(7),
    "icon" VARCHAR(64),
    "maxModuleDepth" SMALLINT NOT NULL DEFAULT 10,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "treeRevision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" UUID NOT NULL,
    "archivedAt" TIMESTAMPTZ(3),
    "archivedById" UUID,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectMember" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "projectId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "isManager" BOOLEAN NOT NULL DEFAULT false,
    "startedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedById" UUID NOT NULL,
    "endedAt" TIMESTAMPTZ(3),
    "endedById" UUID,

    CONSTRAINT "ProjectMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectTeam" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "projectId" UUID NOT NULL,
    "teamId" UUID NOT NULL,
    "linkedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "linkedById" UUID NOT NULL,
    "unlinkedAt" TIMESTAMPTZ(3),
    "unlinkedById" UUID,

    CONSTRAINT "ProjectTeam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectModule" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "projectId" UUID NOT NULL,
    "parentId" UUID,
    "serial" BIGINT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "nameKey" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" UUID NOT NULL,
    "archivedAt" TIMESTAMPTZ(3),
    "archivedById" UUID,

    CONSTRAINT "ProjectModule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Requirement" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "projectId" UUID NOT NULL,
    "moduleId" UUID,
    "serial" BIGINT NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "description" TEXT NOT NULL,
    "priority" "RequirementPriority" NOT NULL DEFAULT 'MEDIA',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "lastRuleNumber" INTEGER NOT NULL DEFAULT 0,
    "lastCriterionNumber" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" UUID NOT NULL,
    "archivedAt" TIMESTAMPTZ(3),
    "archivedById" UUID,

    CONSTRAINT "Requirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RequirementBusinessRule" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "requirementId" UUID NOT NULL,
    "itemNumber" INTEGER NOT NULL,
    "title" VARCHAR(180),
    "description" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" UUID NOT NULL,
    "archivedAt" TIMESTAMPTZ(3),
    "archivedById" UUID,

    CONSTRAINT "RequirementBusinessRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RequirementAcceptanceCriterion" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "requirementId" UUID NOT NULL,
    "itemNumber" INTEGER NOT NULL,
    "title" VARCHAR(180),
    "description" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" UUID NOT NULL,
    "archivedAt" TIMESTAMPTZ(3),
    "archivedById" UUID,

    CONSTRAINT "RequirementAcceptanceCriterion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RequirementHistory" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "requirementId" UUID NOT NULL,
    "revision" INTEGER NOT NULL,
    "actorId" UUID NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "event" VARCHAR(40) NOT NULL,
    "changes" JSONB NOT NULL,
    "correlationId" UUID NOT NULL,

    CONSTRAINT "RequirementHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectSequence" (
    "projectId" UUID NOT NULL,
    "kind" "ProjectSequenceKind" NOT NULL,
    "lastNumber" BIGINT NOT NULL,

    CONSTRAINT "ProjectSequence_pkey" PRIMARY KEY ("projectId","kind")
);

-- CreateIndex
CREATE UNIQUE INDEX "Project_code_key" ON "Project"("code");

-- CreateIndex
CREATE INDEX "Project_primaryOwnerId_idx" ON "Project"("primaryOwnerId");

-- CreateIndex
CREATE INDEX "Project_archivedAt_nameKey_id_idx" ON "Project"("archivedAt", "nameKey", "id");

-- CreateIndex
CREATE INDEX "ProjectMember_userId_endedAt_projectId_idx" ON "ProjectMember"("userId", "endedAt", "projectId");

-- CreateIndex
CREATE INDEX "ProjectMember_projectId_startedAt_id_idx" ON "ProjectMember"("projectId", "startedAt", "id");

-- CreateIndex
CREATE INDEX "ProjectTeam_projectId_unlinkedAt_teamId_idx" ON "ProjectTeam"("projectId", "unlinkedAt", "teamId");

-- CreateIndex
CREATE INDEX "ProjectTeam_teamId_unlinkedAt_idx" ON "ProjectTeam"("teamId", "unlinkedAt");

-- CreateIndex
CREATE INDEX "ProjectModule_projectId_parentId_archivedAt_position_id_idx" ON "ProjectModule"("projectId", "parentId", "archivedAt", "position", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectModule_projectId_id_key" ON "ProjectModule"("projectId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectModule_projectId_serial_key" ON "ProjectModule"("projectId", "serial");

-- CreateIndex
CREATE INDEX "Requirement_projectId_archivedAt_moduleId_id_idx" ON "Requirement"("projectId", "archivedAt", "moduleId", "id");

-- CreateIndex
CREATE INDEX "Requirement_projectId_archivedAt_priority_id_idx" ON "Requirement"("projectId", "archivedAt", "priority", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Requirement_projectId_id_key" ON "Requirement"("projectId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Requirement_projectId_serial_key" ON "Requirement"("projectId", "serial");

-- CreateIndex
CREATE INDEX "RequirementBusinessRule_requirementId_archivedAt_position_i_idx" ON "RequirementBusinessRule"("requirementId", "archivedAt", "position", "id");

-- CreateIndex
CREATE UNIQUE INDEX "RequirementBusinessRule_requirementId_itemNumber_key" ON "RequirementBusinessRule"("requirementId", "itemNumber");

-- CreateIndex
CREATE INDEX "RequirementAcceptanceCriterion_requirementId_archivedAt_pos_idx" ON "RequirementAcceptanceCriterion"("requirementId", "archivedAt", "position", "id");

-- CreateIndex
CREATE UNIQUE INDEX "RequirementAcceptanceCriterion_requirementId_itemNumber_key" ON "RequirementAcceptanceCriterion"("requirementId", "itemNumber");

-- CreateIndex
CREATE INDEX "RequirementHistory_correlationId_idx" ON "RequirementHistory"("correlationId");

-- CreateIndex
CREATE UNIQUE INDEX "RequirementHistory_requirementId_revision_key" ON "RequirementHistory"("requirementId", "revision");

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_primaryOwnerId_fkey" FOREIGN KEY ("primaryOwnerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_archivedById_fkey" FOREIGN KEY ("archivedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ProjectMember" ADD CONSTRAINT "ProjectMember_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ProjectMember" ADD CONSTRAINT "ProjectMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ProjectMember" ADD CONSTRAINT "ProjectMember_startedById_fkey" FOREIGN KEY ("startedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ProjectMember" ADD CONSTRAINT "ProjectMember_endedById_fkey" FOREIGN KEY ("endedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ProjectTeam" ADD CONSTRAINT "ProjectTeam_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ProjectTeam" ADD CONSTRAINT "ProjectTeam_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ProjectTeam" ADD CONSTRAINT "ProjectTeam_linkedById_fkey" FOREIGN KEY ("linkedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ProjectTeam" ADD CONSTRAINT "ProjectTeam_unlinkedById_fkey" FOREIGN KEY ("unlinkedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ProjectModule" ADD CONSTRAINT "ProjectModule_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ProjectModule" ADD CONSTRAINT "ProjectModule_same_project_parent" FOREIGN KEY ("projectId", "parentId") REFERENCES "ProjectModule"("projectId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ProjectModule" ADD CONSTRAINT "ProjectModule_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ProjectModule" ADD CONSTRAINT "ProjectModule_archivedById_fkey" FOREIGN KEY ("archivedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "Requirement" ADD CONSTRAINT "Requirement_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "Requirement" ADD CONSTRAINT "Requirement_same_project_module" FOREIGN KEY ("projectId", "moduleId") REFERENCES "ProjectModule"("projectId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "Requirement" ADD CONSTRAINT "Requirement_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "Requirement" ADD CONSTRAINT "Requirement_archivedById_fkey" FOREIGN KEY ("archivedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "RequirementBusinessRule" ADD CONSTRAINT "RequirementBusinessRule_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "Requirement"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "RequirementBusinessRule" ADD CONSTRAINT "RequirementBusinessRule_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "RequirementBusinessRule" ADD CONSTRAINT "RequirementBusinessRule_archivedById_fkey" FOREIGN KEY ("archivedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "RequirementAcceptanceCriterion" ADD CONSTRAINT "RequirementAcceptanceCriterion_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "Requirement"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "RequirementAcceptanceCriterion" ADD CONSTRAINT "RequirementAcceptanceCriterion_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "RequirementAcceptanceCriterion" ADD CONSTRAINT "RequirementAcceptanceCriterion_archivedById_fkey" FOREIGN KEY ("archivedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "RequirementHistory" ADD CONSTRAINT "RequirementHistory_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "Requirement"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "RequirementHistory" ADD CONSTRAINT "RequirementHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ProjectSequence" ADD CONSTRAINT "ProjectSequence_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;


CREATE UNIQUE INDEX "Project_active_name_key"
  ON "Project" ("nameKey") WHERE "archivedAt" IS NULL;
CREATE UNIQUE INDEX "ProjectMember_active_pair"
  ON "ProjectMember" ("projectId", "userId") WHERE "endedAt" IS NULL;
CREATE UNIQUE INDEX "ProjectTeam_active_pair"
  ON "ProjectTeam" ("projectId", "teamId") WHERE "unlinkedAt" IS NULL;
CREATE UNIQUE INDEX "ProjectModule_active_sibling_name"
  ON "ProjectModule" ("projectId", "parentId", "nameKey")
  NULLS NOT DISTINCT WHERE "archivedAt" IS NULL;

ALTER TABLE "Project"
  ADD CONSTRAINT "Project_code_format" CHECK ("code" ~ '^[A-Z][A-Z0-9]{1,15}$'),
  ADD CONSTRAINT "Project_name_not_blank" CHECK (btrim("name") <> '' AND btrim("nameKey") <> ''),
  ADD CONSTRAINT "Project_description_size" CHECK (char_length("description") <= 4000),
  ADD CONSTRAINT "Project_color_format" CHECK ("color" ~ '^#[0-9A-Fa-f]{6}$'),
  ADD CONSTRAINT "Project_depth_range" CHECK ("maxModuleDepth" BETWEEN 1 AND 30),
  ADD CONSTRAINT "Project_positive_revisions" CHECK ("revision" >= 1 AND "treeRevision" >= 1),
  ADD CONSTRAINT "Project_archive_pair" CHECK (("archivedAt" IS NULL) = ("archivedById" IS NULL));
ALTER TABLE "ProjectMember"
  ADD CONSTRAINT "ProjectMember_end_pair" CHECK (("endedAt" IS NULL) = ("endedById" IS NULL)),
  ADD CONSTRAINT "ProjectMember_chronology" CHECK ("endedAt" >= "startedAt");
ALTER TABLE "ProjectTeam"
  ADD CONSTRAINT "ProjectTeam_end_pair" CHECK (("unlinkedAt" IS NULL) = ("unlinkedById" IS NULL)),
  ADD CONSTRAINT "ProjectTeam_chronology" CHECK ("unlinkedAt" >= "linkedAt");
ALTER TABLE "ProjectModule"
  ADD CONSTRAINT "ProjectModule_not_own_parent" CHECK ("parentId" IS DISTINCT FROM "id"),
  ADD CONSTRAINT "ProjectModule_dimensions" CHECK ("serial" > 0 AND "position" > 0),
  ADD CONSTRAINT "ProjectModule_name_not_blank" CHECK (btrim("name") <> '' AND btrim("nameKey") <> ''),
  ADD CONSTRAINT "ProjectModule_archive_pair" CHECK (("archivedAt" IS NULL) = ("archivedById" IS NULL));
ALTER TABLE "Requirement"
  ADD CONSTRAINT "Requirement_dimensions" CHECK (
    "serial" > 0 AND "revision" > 0 AND "lastRuleNumber" >= 0 AND "lastCriterionNumber" >= 0
  ),
  ADD CONSTRAINT "Requirement_description" CHECK (
    btrim("title") <> '' AND btrim("description") <> '' AND char_length("description") <= 12000
  ),
  ADD CONSTRAINT "Requirement_archive_pair" CHECK (("archivedAt" IS NULL) = ("archivedById" IS NULL));
ALTER TABLE "RequirementBusinessRule"
  ADD CONSTRAINT "RequirementBusinessRule_dimensions" CHECK ("itemNumber" > 0 AND "position" > 0),
  ADD CONSTRAINT "RequirementBusinessRule_description" CHECK (btrim("description") <> '' AND char_length("description") <= 4000),
  ADD CONSTRAINT "RequirementBusinessRule_archive_pair" CHECK (("archivedAt" IS NULL) = ("archivedById" IS NULL));
ALTER TABLE "RequirementAcceptanceCriterion"
  ADD CONSTRAINT "RequirementAcceptanceCriterion_dimensions" CHECK ("itemNumber" > 0 AND "position" > 0),
  ADD CONSTRAINT "RequirementAcceptanceCriterion_description" CHECK (btrim("description") <> '' AND char_length("description") <= 4000),
  ADD CONSTRAINT "RequirementAcceptanceCriterion_archive_pair" CHECK (("archivedAt" IS NULL) = ("archivedById" IS NULL));
ALTER TABLE "RequirementHistory"
  ADD CONSTRAINT "RequirementHistory_shape" CHECK ("revision" > 0 AND jsonb_typeof("changes") = 'object');
ALTER TABLE "ProjectSequence"
  ADD CONSTRAINT "ProjectSequence_positive_number" CHECK ("lastNumber" > 0);

CREATE FUNCTION prj_keep_project_identity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."id" IS DISTINCT FROM OLD."id" OR NEW."code" IS DISTINCT FROM OLD."code" THEN
    RAISE EXCEPTION 'Identificador do projeto é imutável' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "Project_immutable_identifier"
  BEFORE UPDATE OF "id", "code" ON "Project"
  FOR EACH ROW EXECUTE FUNCTION prj_keep_project_identity();

CREATE FUNCTION prj_reject_history_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'O registro histórico é imutável' USING ERRCODE = '23514';
END;
$$;
CREATE TRIGGER "RequirementHistory_append_only"
  BEFORE UPDATE OR DELETE ON "RequirementHistory"
  FOR EACH ROW EXECUTE FUNCTION prj_reject_history_change();


COMMIT;
