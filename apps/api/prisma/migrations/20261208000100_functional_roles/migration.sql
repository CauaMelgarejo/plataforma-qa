BEGIN;

SELECT pg_advisory_xact_lock(812322, 1);
LOCK TABLE "User", "UserRole", "UserPermission", "Invitation" IN ACCESS EXCLUSIVE MODE;

CREATE TYPE "FunctionalRole" AS ENUM ('QA', 'VIS');
ALTER TABLE "User" ADD COLUMN "functionalRole" "FunctionalRole";
ALTER TABLE "Invitation" ADD COLUMN "functionalRole" "FunctionalRole" NOT NULL DEFAULT 'VIS';

-- A restored account starts with the least privileged profile. Historical
-- grants remain available for audit and do not participate in authorization.
UPDATE "User" SET "functionalRole" = 'VIS' WHERE "disabledAt" IS NOT NULL;

WITH mapped AS (
    SELECT ur."userId", MIN(CASE WHEN r.code IN ('ADM', 'LQA', 'QA') THEN 'QA' ELSE 'VIS' END) AS target
    FROM "UserRole" ur
    JOIN "Role" r ON r.id = ur."roleId"
    WHERE ur."revokedAt" IS NULL
    GROUP BY ur."userId"
    HAVING COUNT(DISTINCT CASE WHEN r.code IN ('ADM', 'LQA', 'QA') THEN 'QA' ELSE 'VIS' END) = 1
)
UPDATE "User" u SET "functionalRole" = mapped.target::"FunctionalRole"
FROM mapped
WHERE u.id = mapped."userId" AND u."disabledAt" IS NULL
AND NOT EXISTS (
    SELECT 1 FROM "UserPermission" p WHERE p."userId" = u.id AND p."revokedAt" IS NULL
);

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM "User" WHERE "functionalRole" IS NULL) THEN
        RAISE EXCEPTION 'Existem contas ativas sem destino inequívoco ou com exceções individuais.';
    END IF;
    IF EXISTS (SELECT 1 FROM "User") AND NOT EXISTS (
        SELECT 1 FROM "User" WHERE "disabledAt" IS NULL AND "functionalRole" = 'QA'
    ) THEN
        RAISE EXCEPTION 'A migração exige ao menos uma conta QA ativa.';
    END IF;
END $$;

INSERT INTO "AuditLog" (action, "actorKind", "subjectUserId", "resourceKind", "resourceId", outcome, "correlationId", metadata)
SELECT 'identity.authorization.functional_role_migrated', 'SYSTEM', u.id, 'user', u.id, 'SUCCEEDED', gen_random_uuid(),
    jsonb_build_object('profile', u."functionalRole", 'inactive', u."disabledAt" IS NOT NULL,
        'previousRoles', COALESCE((SELECT jsonb_agg(r.code ORDER BY r.code) FROM "UserRole" ur
            JOIN "Role" r ON r.id = ur."roleId" WHERE ur."userId" = u.id AND ur."revokedAt" IS NULL), '[]'::jsonb))
FROM "User" u;

ALTER TABLE "User" ALTER COLUMN "functionalRole" SET DEFAULT 'VIS', ALTER COLUMN "functionalRole" SET NOT NULL;

COMMIT;
