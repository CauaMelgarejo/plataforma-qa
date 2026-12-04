BEGIN;

CREATE TYPE "RoleCode" AS ENUM ('ADM', 'LQA', 'QA', 'DEV', 'LD', 'VIS');
CREATE TYPE "PermissionEffect" AS ENUM ('ALLOW', 'DENY');
CREATE TYPE "TokenState" AS ENUM ('PENDING', 'CONSUMED', 'REVOKED', 'SUPERSEDED', 'EXPIRED');
CREATE TYPE "DeliveryStatus" AS ENUM ('PREPARING', 'SENT', 'FAILED', 'UNKNOWN');
CREATE TYPE "SessionRevocationReason" AS ENUM
    ('LOGOUT', 'SELF', 'ADMIN', 'PASSWORD_RESET', 'PASSWORD_CHANGE', 'USER_DISABLED', 'KEY_COMPROMISED');
CREATE TYPE "AuditActorKind" AS ENUM ('USER', 'ANONYMOUS', 'SYSTEM', 'LOCAL_OPERATOR');
CREATE TYPE "AuditOutcome" AS ENUM ('SUCCEEDED', 'REJECTED', 'FAILED');

CREATE TABLE "User" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "email" text NOT NULL,
    "emailNormalized" text COLLATE "C" NOT NULL,
    "displayName" text NOT NULL,
    "passwordHash" text NOT NULL,
    "passwordChangedAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "disabledAt" timestamptz(3),
    CHECK ("emailNormalized" <> ''),
    CHECK ("disabledAt" IS NULL OR "disabledAt" >= "createdAt")
);
CREATE UNIQUE INDEX "User_emailNormalized_key" ON "User" ("emailNormalized");
CREATE INDEX "User_disabledAt_createdAt_idx" ON "User" ("disabledAt", "createdAt");

CREATE TABLE "Invitation" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "email" text NOT NULL,
    "emailNormalized" text COLLATE "C" NOT NULL,
    "tokenDigest" bytea NOT NULL,
    "keyVersion" smallint NOT NULL,
    "state" "TokenState" NOT NULL DEFAULT 'PENDING',
    "deliveryStatus" "DeliveryStatus" NOT NULL DEFAULT 'PREPARING',
    "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" timestamptz(3) NOT NULL,
    "closedAt" timestamptz(3),
    "issuedById" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "consumedById" uuid REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "supersedesId" uuid REFERENCES "Invitation" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CHECK ("emailNormalized" <> ''),
    CHECK (octet_length("tokenDigest") = 32),
    CHECK ("keyVersion" > 0),
    CHECK ("expiresAt" = "createdAt" + interval '72 hours'),
    CHECK (("state" = 'PENDING') = ("closedAt" IS NULL)),
    CHECK (("state" = 'CONSUMED') = ("consumedById" IS NOT NULL)),
    CHECK ("closedAt" IS NULL OR "closedAt" >= "createdAt"),
    CHECK ("supersedesId" IS DISTINCT FROM "id")
);
CREATE UNIQUE INDEX "Invitation_tokenDigest_key" ON "Invitation" ("tokenDigest");
CREATE UNIQUE INDEX "Invitation_consumedById_key" ON "Invitation" ("consumedById");
CREATE UNIQUE INDEX "Invitation_supersedesId_key" ON "Invitation" ("supersedesId");
CREATE UNIQUE INDEX "Invitation_pending_recipient_key"
    ON "Invitation" ("emailNormalized") WHERE "state" = 'PENDING';
CREATE INDEX "Invitation_emailNormalized_createdAt_idx" ON "Invitation" ("emailNormalized", "createdAt");
CREATE INDEX "Invitation_expiresAt_idx" ON "Invitation" ("expiresAt");
CREATE INDEX "Invitation_issuedById_idx" ON "Invitation" ("issuedById");
CREATE INDEX "Invitation_keyVersion_state_idx" ON "Invitation" ("keyVersion", "state");

CREATE TABLE "Session" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "tokenDigest" bytea NOT NULL,
    "keyVersion" smallint NOT NULL,
    "deviceLabel" text,
    "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActivityAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "absoluteExpiresAt" timestamptz(3) NOT NULL,
    "revokedAt" timestamptz(3),
    "revocationReason" "SessionRevocationReason",
    CHECK (octet_length("tokenDigest") = 32),
    CHECK ("keyVersion" > 0),
    CHECK ("absoluteExpiresAt" = "createdAt" + interval '12 hours'),
    CHECK ("createdAt" <= "lastActivityAt" AND "lastActivityAt" < "absoluteExpiresAt"),
    CHECK (("revokedAt" IS NULL) = ("revocationReason" IS NULL)),
    CHECK ("revokedAt" IS NULL OR "revokedAt" >= "createdAt")
);
CREATE UNIQUE INDEX "Session_tokenDigest_key" ON "Session" ("tokenDigest");
CREATE INDEX "Session_userId_revokedAt_idx" ON "Session" ("userId", "revokedAt");
CREATE INDEX "Session_lastActivityAt_idx" ON "Session" ("lastActivityAt");
CREATE INDEX "Session_absoluteExpiresAt_idx" ON "Session" ("absoluteExpiresAt");
CREATE INDEX "Session_keyVersion_revokedAt_idx" ON "Session" ("keyVersion", "revokedAt");

CREATE TABLE "PasswordResetToken" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "tokenDigest" bytea NOT NULL,
    "keyVersion" smallint NOT NULL,
    "state" "TokenState" NOT NULL DEFAULT 'PENDING',
    "deliveryStatus" "DeliveryStatus" NOT NULL DEFAULT 'PREPARING',
    "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" timestamptz(3) NOT NULL,
    "closedAt" timestamptz(3),
    "supersedesId" uuid REFERENCES "PasswordResetToken" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CHECK (octet_length("tokenDigest") = 32),
    CHECK ("keyVersion" > 0),
    CHECK ("expiresAt" = "createdAt" + interval '30 minutes'),
    CHECK (("state" = 'PENDING') = ("closedAt" IS NULL)),
    CHECK ("closedAt" IS NULL OR "closedAt" >= "createdAt"),
    CHECK ("supersedesId" IS DISTINCT FROM "id")
);
CREATE UNIQUE INDEX "PasswordResetToken_tokenDigest_key" ON "PasswordResetToken" ("tokenDigest");
CREATE UNIQUE INDEX "PasswordResetToken_supersedesId_key" ON "PasswordResetToken" ("supersedesId");
CREATE UNIQUE INDEX "PasswordResetToken_pending_user_key"
    ON "PasswordResetToken" ("userId") WHERE "state" = 'PENDING';
CREATE INDEX "PasswordResetToken_userId_createdAt_idx" ON "PasswordResetToken" ("userId", "createdAt");
CREATE INDEX "PasswordResetToken_expiresAt_idx" ON "PasswordResetToken" ("expiresAt");
CREATE INDEX "PasswordResetToken_keyVersion_state_idx" ON "PasswordResetToken" ("keyVersion", "state");

CREATE TABLE "Role" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "code" "RoleCode" NOT NULL,
    "label" text NOT NULL
);
CREATE UNIQUE INDEX "Role_code_key" ON "Role" ("code");

CREATE TABLE "Permission" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "code" text NOT NULL,
    "resource" text NOT NULL,
    "operation" text NOT NULL
);
CREATE UNIQUE INDEX "Permission_code_key" ON "Permission" ("code");
CREATE UNIQUE INDEX "Permission_resource_operation_key" ON "Permission" ("resource", "operation");

CREATE TABLE "RolePermission" (
    "roleId" uuid NOT NULL REFERENCES "Role" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "permissionId" uuid NOT NULL REFERENCES "Permission" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    PRIMARY KEY ("roleId", "permissionId")
);
CREATE INDEX "RolePermission_permissionId_idx" ON "RolePermission" ("permissionId");

CREATE TABLE "UserRole" (
    "userId" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "roleId" uuid NOT NULL REFERENCES "Role" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "grantedAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "grantedById" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "revokedAt" timestamptz(3),
    "revokedById" uuid REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    PRIMARY KEY ("userId", "roleId"),
    CHECK (("revokedAt" IS NULL) = ("revokedById" IS NULL)),
    CHECK ("revokedAt" IS NULL OR "revokedAt" >= "grantedAt")
);
CREATE INDEX "UserRole_roleId_revokedAt_idx" ON "UserRole" ("roleId", "revokedAt");

CREATE TABLE "UserPermission" (
    "userId" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "permissionId" uuid NOT NULL REFERENCES "Permission" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "effect" "PermissionEffect" NOT NULL,
    "setAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "setById" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "revokedAt" timestamptz(3),
    "revokedById" uuid REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    PRIMARY KEY ("userId", "permissionId"),
    CHECK (("revokedAt" IS NULL) = ("revokedById" IS NULL)),
    CHECK ("revokedAt" IS NULL OR "revokedAt" >= "setAt")
);
CREATE INDEX "UserPermission_permissionId_revokedAt_idx" ON "UserPermission" ("permissionId", "revokedAt");

CREATE TABLE "Team" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" text NOT NULL,
    "nameNormalized" text COLLATE "C" NOT NULL,
    "description" text,
    "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "archivedAt" timestamptz(3),
    "archivedById" uuid REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    CHECK ("nameNormalized" <> ''),
    CHECK (("archivedAt" IS NULL) = ("archivedById" IS NULL)),
    CHECK ("archivedAt" IS NULL OR "archivedAt" >= "createdAt")
);
CREATE INDEX "Team_archivedAt_name_idx" ON "Team" ("archivedAt", "name");
CREATE UNIQUE INDEX "Team_active_nameNormalized_key" ON "Team" ("nameNormalized") WHERE "archivedAt" IS NULL;

CREATE TABLE "TeamMember" (
    "teamId" uuid NOT NULL REFERENCES "Team" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "userId" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "addedAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "addedById" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "removedAt" timestamptz(3),
    "removedById" uuid REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    PRIMARY KEY ("teamId", "userId"),
    CHECK (("removedAt" IS NULL) = ("removedById" IS NULL)),
    CHECK ("removedAt" IS NULL OR "removedAt" >= "addedAt")
);
CREATE INDEX "TeamMember_userId_removedAt_idx" ON "TeamMember" ("userId", "removedAt");

CREATE TABLE "AuditLog" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "action" text NOT NULL,
    "actorKind" "AuditActorKind" NOT NULL,
    "actorId" uuid REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "subjectUserId" uuid REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
    "resourceKind" text NOT NULL,
    "resourceId" uuid,
    "occurredAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "outcome" "AuditOutcome" NOT NULL,
    "correlationId" uuid NOT NULL,
    "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
    CHECK (("actorKind" = 'USER') = ("actorId" IS NOT NULL)),
    CHECK (jsonb_typeof("metadata") = 'object')
);
CREATE INDEX "AuditLog_actorId_occurredAt_idx" ON "AuditLog" ("actorId", "occurredAt");
CREATE INDEX "AuditLog_subjectUserId_occurredAt_idx" ON "AuditLog" ("subjectUserId", "occurredAt");
CREATE INDEX "AuditLog_resourceKind_resourceId_occurredAt_idx"
    ON "AuditLog" ("resourceKind", "resourceId", "occurredAt");
CREATE INDEX "AuditLog_correlationId_idx" ON "AuditLog" ("correlationId");

CREATE TABLE "RateLimitBucket" (
    "keyHash" bytea PRIMARY KEY,
    "eventsAt" timestamptz(3)[] NOT NULL DEFAULT '{}',
    "pendingReservations" jsonb NOT NULL DEFAULT '{}'::jsonb,
    "expiresAt" timestamptz(3) NOT NULL,
    CHECK (octet_length("keyHash") = 32),
    CHECK (jsonb_typeof("pendingReservations") = 'object')
);
CREATE INDEX "RateLimitBucket_expiresAt_idx" ON "RateLimitBucket" ("expiresAt");

INSERT INTO "Role" ("code", "label") VALUES
    ('ADM', 'Administrador'),
    ('LQA', 'QA Lead'),
    ('QA',  'QA'),
    ('DEV', 'Dev'),
    ('LD',  'Dev Lead'),
    ('VIS', 'Viewer');

INSERT INTO "Permission" ("code", "resource", "operation")
SELECT 'admin.' || resource || '.' || operation, resource, operation
FROM (VALUES
    ('users', 'read'),
    ('users', 'update'),
    ('users', 'deactivate'),
    ('users', 'reactivate'),
    ('sessions', 'revoke'),
    ('teams', 'read'),
    ('teams', 'create'),
    ('teams', 'update'),
    ('teams', 'archive'),
    ('teams', 'members.update'),
    ('roles', 'read'),
    ('permissions', 'read'),
    ('user-roles', 'read'),
    ('user-roles', 'update'),
    ('user-permissions', 'read'),
    ('user-permissions', 'update'),
    ('invitations', 'read'),
    ('invitations', 'issue'),
    ('invitations', 'resend'),
    ('invitations', 'revoke')
) AS catalog(resource, operation);

INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT "Role"."id", "Permission"."id"
FROM "Role" CROSS JOIN "Permission"
WHERE "Role"."code" = 'ADM';

COMMIT;
