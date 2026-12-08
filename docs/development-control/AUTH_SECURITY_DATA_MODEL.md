# Modelo físico proposto — Etapa 03, Autenticação e Segurança

**Atualização de 08/12/2026.** O perfil único passou a ser armazenado em User e Invitation. As relações de perfis e concessões descritas abaixo permanecem como dados históricos. [Política vigente](../02-business/PERMISSIONS.md) · [Transição](DECISION_LOG.md#transição-local-para-dois-perfis--08122026)


04/12/2026. Especificação documental para revisão e aprovação técnica. O schema e a migration abaixo são propostas. A baseline da fundação usa PostgreSQL, Prisma e schema executável sem entidades de domínio. [Decisões aprovadas](AUTH_SECURITY_APPROVED_DECISIONS.md) · [Políticas](AUTH_SECURITY_POLICIES.md) · [Permissões](AUTH_SECURITY_PERMISSION_MATRIX.md) · [Modelo oficial de referência](../04-architecture/DATABASE.md)

## Fronteira e convenções

- PostgreSQL 17 e Prisma 7 da fundação. UUID gerado pelo PostgreSQL para entidades, chaves compostas para vínculos e chaves binárias derivadas para limitação. Datas `timestamptz(3)`, com referência temporal do banco para validade, expiração e auditoria. `?` indica campo opcional. `@updatedAt` é gerenciado pelo Prisma e deve ser informado nas escritas SQL especializadas.
- O motor recebe um contexto tipado. Nesta etapa persiste-se o contexto global de identidade, sem tabela de projeto, associação a projetos ou FK fictícia. Uma operação com escopo de projeto sem contexto autorizado será negada. As permissões funcionais de QA e de outros módulos não integram o seed desta etapa.
- E-mail canônico comparado por unicidade de `emailNormalized` com collation exata `C`. Um único caminho de normalização aplica DEC-SEC-07 em cadastro, convite, login, recuperação e bootstrap, antes de calcular chaves de limites. E-mail exibido e e-mail canônico são dados pessoais e a resposta pública de recuperação independe da presença deles. A codificação exata da normalização Unicode e a decisão sobre alterações futuras de endereço acompanham a revisão das políticas.
- O hash da senha registra algoritmo e parâmetros em formato PHC. Tokens de sessão, convite e redefinição são segredos distintos de seus UUIDs de registro. O banco guarda somente digests binários de 32 bytes, derivados de tokens aleatórios de alta entropia e separados por finalidade, e a versão interna da chave, que permite revogação seletiva. Parâmetros, chaves e rotação ficam nas políticas. O desafio CSRF pré-autenticação segue a proposta stateless da camada HTTP, sem entidade.

## Relacionamentos

```mermaid
erDiagram
    User ||--o{ Session : possui
    User ||--o{ PasswordResetToken : possui
    User ||--o{ Invitation : emite
    User o|--o| Invitation : consome
    Invitation o|--o| Invitation : substitui
    PasswordResetToken o|--o| PasswordResetToken : substitui
    User ||--o{ UserRole : recebe
    Role ||--o{ UserRole : associa
    Role ||--o{ RolePermission : concede
    Permission ||--o{ RolePermission : referencia
    User ||--o{ UserPermission : recebe
    Permission ||--o{ UserPermission : referencia
    Team ||--o{ TeamMember : inclui
    User ||--o{ TeamMember : integra
    User o|--o{ AuditLog : ator
    User o|--o{ AuditLog : pessoa_afetada
    RateLimitBucket {
      bytes keyHash PK
      datetime eventsAt
      json pendingReservations
      datetime expiresAt
    }
```

O diagrama realça o titular ou o alvo. Os vínculos mutáveis também têm autoria via FK, inclusive concessão, revogação, criação e arquivamento. Um usuário criado por convite consome no máximo um registro de convite. Um administrador criado pelo comando controlado pode ter zero convites. A FK do evento para pessoa afetada é preenchida quando aplicável. O recurso técnico do evento pode referenciar um identificador de sessão ou token histórico ainda após sua eventual limpeza.

## Dicionário e ciclo de vida

O schema fornece o tipo, a nulabilidade, os padrões, as chaves e os índices de cada campo. Além das unicidades explícitas, a migration fecha as condições que não estão expressas no Prisma. FKs de negócio usam `RESTRICT` para preservar referências e evitar cascatas.

| Entidade | Finalidade, identidade e relações | Dados sensíveis e ciclo de vida | Concorrência e índices |
|---|---|---|---|
| `User` | Credencial ativa quando `disabledAt` é nulo. UUID e unicidade canônica. Referência para sessões, convites e vínculos. | E-mail e nome são dados pessoais. `passwordHash` e `passwordChangedAt` são internos. Desativação preserva o registro e revoga sessões e recuperação. Reativação auditada consiste em voltar a deixar `disabledAt` nulo, sem reativar credenciais de sessão. | Colisão de e-mail é arbitrada pelo índice único. Transações de segurança serializam alterações da conta na linha do usuário. Administração e último ADM têm trava adicional. Índice por desativação/data para listagem. |
| `Invitation` | Emissão para e-mail canônico. Autor obrigatório, usuário consumidor opcional/único, antecessor opcional/único. Estado do token e estado de entrega separados. | E-mail e digest internos. Token bruto transitório em memória até o envio. Preserva estados terminais e autoria. A retenção definitiva segue em revisão. | Digest único. Índice parcial impede dois registros pendentes para o mesmo destinatário canônico. Índices por destinatário/data, validade, emissor e ligações singulares. |
| `Session` | UUID público de gerenciamento, distinto da credencial bearer. Usuário obrigatório, início, última atividade, expiração absoluta, revogação e causa. | Digest, versão da chave e etiqueta opcional de dispositivo são internos, com projeção segura da etiqueta para o titular. Sem IP bruto, segredo de cookie ou identificação persistente de navegador no modelo. Limpeza por lote será definida adiante. | Digest único. Índices por titular/revogação, versão da chave e prazos para revogação, listagem e futura limpeza. Linha do titular coordena criação/alterações de sessão com senha e desativação. |
| `PasswordResetToken` | Recuperação associada a usuário existente. Estados e histórico de substituição. A expiração é de 30 minutos desde a persistência. | Digest protegido. Resposta pública do pedido é uniforme e o envio ocorre só para conta ativa elegível. Preservar o evento de auditoria quando houver limpeza futura. | Índice parcial de pendente por usuário, digest único e índices por conta/data e por validade. A linha do titular controla substituição, consumo, desativação e troca de senha. |
| `Role` | Seis perfis do catálogo, código único `ADM`, `LQA`, `QA`, `DEV`, `LD` e `VIS`. | Sem segredo. Códigos estáveis e sem fluxo genérico de exclusão. Matriz padrão revisada por migration versionada. | Linha `ADM` provisionada no seed serve de trava estável para o bootstrap e para mutações com impacto administrativo. |
| `Permission` | Código global e recurso/operação estáveis. N:M com perfis e usuários. | Sem segredo. Catálogo provisionado por migration a partir da matriz validada. Sem concessão por códigos fora dele. | Código único e unicidade por recurso/operação. Muda apenas por revisão de contrato, dados e autorização. |
| `RolePermission` | Relação N:M de concessões padrão positivas. PK perfil/permissão. | Sem segredo. Sem CRUD genérico de privilégios padrão. Histórico de alteração permanece em migration versionada, com revisão de segurança. | PK evita duplicatas e índice inverso suporta avaliação e inspeção de impacto a partir da permissão. |
| `UserRole` | Associação N:M de vários perfis por usuário. PK usuário/perfil, FK do autor e FK opcional de quem revogou. | Vínculo revogado preservado. Reatribuição reativa o vínculo e registra o antes/depois no log. | PK e índice inverso. Serializar operações de papel administrativo com a guarda de último ADM e revalidar o ator antes de gravar. |
| `UserPermission` | Uma decisão explícita por usuário e código global. Efeito `ALLOW` ou `DENY`; revogação restaura a decisão da matriz aplicável. | Vínculo e efeito são dados internos de acesso. Autoria e mudança registradas. | PK par usuário/permissão evita `ALLOW` e `DENY` concorrentes. Indexação inversa por código. Restrições efetivas lidas após commit no início de cada transação de autorização. |
| `Team` | Equipe de pessoas, sem concessão implícita de autoridade. UUID e nome. | Nome e descrição internos. Arquivar preserva membros históricos e impede novas inclusões. | Trava da linha da equipe serializa arquivo, inclusão e remoção. Índice por estado/nome para listagem. |
| `TeamMember` | Vínculo N:M equipe/usuário. PK composta e autoria de inclusão/remoção. | Histórico auditado, sem exclusão automática ao desativar um usuário. | PK evita inclusão duplicada. Índice inverso e FK de ambos os lados. Adição confere equipe e usuário válidos dentro da transação. |
| `AuditLog` | Evento de identidade com UUID, tipo de ator, autor e sujeito opcionais, ação, recurso, resultado e correlação. | Somente metadados permitidos e escritos pelo domínio. Nenhum segredo, cookie, senha ou token em payload. Proposta append-only com papel de runtime sem UPDATE/DELETE na tabela, a validar sem decidir credenciais físicas. | Evento de sucesso gravado na transação da mutação. Evento de falha em unidade própria conforme política. FKs para usuários preservam autoria e índices por ator, pessoa, recurso e correlação suportam verificações internas autorizadas. |
| `RateLimitBucket` | Única tabela adicional. Janela deslizante compartilhada em PostgreSQL, com chaves derivadas de finalidade, escopo e identificador canônico/origem. Nenhum Redis necessário na proposta. | Sem e-mail ou IP bruto. A chave deriva por HMAC com segredo de finalidade separado e `eventsAt` retém apenas instantes admitidos no intervalo ativo. `pendingReservations` é um mapa interno de identificador de reserva a prazo, vazio fora do limite de falhas de login por conta. Limpeza por expiração técnica, separada da retenção de auditoria. | PK binária. Upsert e trava de linha por chave. Podar ocorrências e reservas vencidas, contar e reservar capacidade na mesma transação. Ordenar chaves de uma operação antes de travar. Índice em `expiresAt`. |

## Prisma proposto

Manter os blocos `generator` e `datasource` atuais. Acrescentar os modelos abaixo somente após aprovação. A permissão de projeto permanece uma fronteira de aplicação nesta etapa.

```prisma
enum RoleCode {
  ADM
  LQA
  QA
  DEV
  LD
  VIS
}

enum PermissionEffect {
  ALLOW
  DENY
}

enum TokenState {
  PENDING
  CONSUMED
  REVOKED
  SUPERSEDED
  EXPIRED
}

enum DeliveryStatus {
  PREPARING
  SENT
  FAILED
  UNKNOWN
}

enum SessionRevocationReason {
  LOGOUT
  SELF
  ADMIN
  PASSWORD_RESET
  PASSWORD_CHANGE
  USER_DISABLED
  KEY_COMPROMISED
}

enum AuditActorKind {
  USER
  ANONYMOUS
  SYSTEM
  LOCAL_OPERATOR
}

enum AuditOutcome {
  SUCCEEDED
  REJECTED
  FAILED
}

model User {
  id                String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  email             String
  emailNormalized   String    @unique
  displayName       String
  passwordHash      String
  passwordChangedAt DateTime  @default(now()) @db.Timestamptz(3)
  createdAt         DateTime  @default(now()) @db.Timestamptz(3)
  updatedAt         DateTime  @default(now()) @updatedAt @db.Timestamptz(3)
  disabledAt        DateTime? @db.Timestamptz(3)

  sessions          Session[]
  passwordResets    PasswordResetToken[]
  invitationsIssued Invitation[]          @relation("InvitationIssuer")
  acceptedInvite    Invitation?           @relation("InvitationConsumer")
  roles             UserRole[]            @relation("UserRoleOwner")
  rolesGranted      UserRole[]            @relation("UserRoleGranter")
  rolesRevoked      UserRole[]            @relation("UserRoleRevoker")
  permissions       UserPermission[]      @relation("UserPermissionOwner")
  permissionsSet    UserPermission[]      @relation("UserPermissionSetter")
  permissionsRevoked UserPermission[]     @relation("UserPermissionRevoker")
  teamsCreated      Team[]                @relation("TeamCreator")
  teamsArchived     Team[]                @relation("TeamArchiver")
  memberships       TeamMember[]          @relation("TeamMemberOwner")
  membershipsAdded  TeamMember[]          @relation("TeamMemberAdder")
  membershipsRemoved TeamMember[]         @relation("TeamMemberRemover")
  auditAsActor      AuditLog[]            @relation("AuditActor")
  auditAsSubject    AuditLog[]            @relation("AuditSubject")

  @@index([disabledAt, createdAt])
}

model Invitation {
  id               String         @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  email            String
  emailNormalized  String
  tokenDigest      Bytes          @unique @db.ByteA
  keyVersion       Int            @db.SmallInt
  state            TokenState     @default(PENDING)
  deliveryStatus   DeliveryStatus @default(PREPARING)
  createdAt        DateTime       @default(now()) @db.Timestamptz(3)
  expiresAt        DateTime       @db.Timestamptz(3)
  closedAt         DateTime?      @db.Timestamptz(3)
  issuedById       String         @db.Uuid
  consumedById     String?        @unique @db.Uuid
  supersedesId     String?        @unique @db.Uuid

  issuedBy    User        @relation("InvitationIssuer", fields: [issuedById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  consumedBy  User?       @relation("InvitationConsumer", fields: [consumedById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  supersedes  Invitation? @relation("InvitationReplacement", fields: [supersedesId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  replacedBy  Invitation? @relation("InvitationReplacement")

  @@index([emailNormalized, createdAt])
  @@index([expiresAt])
  @@index([issuedById])
  @@index([keyVersion, state])
}

model Session {
  id               String                   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId           String                   @db.Uuid
  tokenDigest      Bytes                    @unique @db.ByteA
  keyVersion       Int                      @db.SmallInt
  deviceLabel      String?
  createdAt        DateTime                 @default(now()) @db.Timestamptz(3)
  lastActivityAt   DateTime                 @default(now()) @db.Timestamptz(3)
  absoluteExpiresAt DateTime                @db.Timestamptz(3)
  revokedAt        DateTime?                @db.Timestamptz(3)
  revocationReason SessionRevocationReason?

  user User @relation(fields: [userId], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@index([userId, revokedAt])
  @@index([lastActivityAt])
  @@index([absoluteExpiresAt])
  @@index([keyVersion, revokedAt])
}

model PasswordResetToken {
  id             String         @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  userId         String         @db.Uuid
  tokenDigest    Bytes          @unique @db.ByteA
  keyVersion     Int            @db.SmallInt
  state          TokenState     @default(PENDING)
  deliveryStatus DeliveryStatus @default(PREPARING)
  createdAt      DateTime       @default(now()) @db.Timestamptz(3)
  expiresAt      DateTime       @db.Timestamptz(3)
  closedAt       DateTime?      @db.Timestamptz(3)
  supersedesId   String?        @unique @db.Uuid

  user        User                @relation(fields: [userId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  supersedes  PasswordResetToken? @relation("ResetReplacement", fields: [supersedesId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  replacedBy  PasswordResetToken? @relation("ResetReplacement")

  @@index([userId, createdAt])
  @@index([expiresAt])
  @@index([keyVersion, state])
}

model Role {
  id          String           @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  code        RoleCode         @unique
  label       String
  permissions RolePermission[]
  users       UserRole[]
}

model Permission {
  id        String           @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  code      String           @unique
  resource  String
  operation String
  roles     RolePermission[]
  users     UserPermission[]

  @@unique([resource, operation])
}

model RolePermission {
  roleId       String     @db.Uuid
  permissionId String     @db.Uuid
  role         Role       @relation(fields: [roleId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  permission   Permission @relation(fields: [permissionId], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@id([roleId, permissionId])
  @@index([permissionId])
}

model UserRole {
  userId      String    @db.Uuid
  roleId      String    @db.Uuid
  grantedAt   DateTime  @default(now()) @db.Timestamptz(3)
  grantedById String    @db.Uuid
  revokedAt   DateTime? @db.Timestamptz(3)
  revokedById String?   @db.Uuid

  user      User  @relation("UserRoleOwner", fields: [userId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  role      Role  @relation(fields: [roleId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  grantedBy User  @relation("UserRoleGranter", fields: [grantedById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  revokedBy User? @relation("UserRoleRevoker", fields: [revokedById], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@id([userId, roleId])
  @@index([roleId, revokedAt])
}

model UserPermission {
  userId       String           @db.Uuid
  permissionId String           @db.Uuid
  effect       PermissionEffect
  setAt        DateTime         @default(now()) @db.Timestamptz(3)
  setById      String           @db.Uuid
  revokedAt    DateTime?        @db.Timestamptz(3)
  revokedById  String?          @db.Uuid

  user       User       @relation("UserPermissionOwner", fields: [userId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  permission Permission @relation(fields: [permissionId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  setBy      User       @relation("UserPermissionSetter", fields: [setById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  revokedBy  User?      @relation("UserPermissionRevoker", fields: [revokedById], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@id([userId, permissionId])
  @@index([permissionId, revokedAt])
}

model Team {
  id           String       @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  name         String
  nameNormalized String
  description  String?
  createdAt    DateTime     @default(now()) @db.Timestamptz(3)
  updatedAt    DateTime     @default(now()) @updatedAt @db.Timestamptz(3)
  createdById  String       @db.Uuid
  archivedAt   DateTime?    @db.Timestamptz(3)
  archivedById String?      @db.Uuid
  members      TeamMember[]

  createdBy  User  @relation("TeamCreator", fields: [createdById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  archivedBy User? @relation("TeamArchiver", fields: [archivedById], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@index([archivedAt, name])
}

model TeamMember {
  teamId      String    @db.Uuid
  userId      String    @db.Uuid
  addedAt     DateTime  @default(now()) @db.Timestamptz(3)
  addedById   String    @db.Uuid
  removedAt   DateTime? @db.Timestamptz(3)
  removedById String?   @db.Uuid

  team      Team  @relation(fields: [teamId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  user      User  @relation("TeamMemberOwner", fields: [userId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  addedBy   User  @relation("TeamMemberAdder", fields: [addedById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  removedBy User? @relation("TeamMemberRemover", fields: [removedById], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@id([teamId, userId])
  @@index([userId, removedAt])
}

model AuditLog {
  id            String         @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  action        String
  actorKind     AuditActorKind
  actorId       String?        @db.Uuid
  subjectUserId String?        @db.Uuid
  resourceKind  String
  resourceId    String?        @db.Uuid
  occurredAt    DateTime       @default(now()) @db.Timestamptz(3)
  outcome       AuditOutcome
  correlationId String         @db.Uuid
  metadata      Json           @default("{}")

  actor   User? @relation("AuditActor", fields: [actorId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  subject User? @relation("AuditSubject", fields: [subjectUserId], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@index([actorId, occurredAt])
  @@index([subjectUserId, occurredAt])
  @@index([resourceKind, resourceId, occurredAt])
  @@index([correlationId])
}

model RateLimitBucket {
  keyHash             Bytes      @id @db.ByteA
  eventsAt            DateTime[] @default([]) @db.Timestamptz(3)
  pendingReservations Json       @default("{}")
  expiresAt           DateTime   @db.Timestamptz(3)

  @@index([expiresAt])
}
```

## Primeira migration funcional proposta

Destino candidato após aprovação `apps/api/prisma/migrations/<identificador>_identity_access/migration.sql`. Gerar a primeira versão com Prisma 7 a partir do schema revisado e comparar com o SQL proposto. A versão final deve portar os `CHECK`, collations, índices parciais e seed de catálogo. Ausência de `Project`, criação de usuários, credenciais padrão e efeitos SMTP deve ser verificada na revisão da migration. Antes de aplicar, comparar geração em banco vazio e geração do cliente e verificar o caminho de recuperação em ambiente descartável. O SQL abaixo é documentação. [Personalização de migrations no Prisma 7](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/customizing-migrations) · [Índices parciais no PostgreSQL 17](https://www.postgresql.org/docs/17/indexes-partial.html)

```sql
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
```

### Invariantes físicas e operacionais

- A validade usa uma amostra do relógio real do primário (`clock_timestamp()`), obtida após todas as travas pertinentes e reduzida à precisão de milissegundos. `CURRENT_TIMESTAMP` não representa o instante pós-espera. Aplicar o mesmo valor explícito na criação e no cálculo do vencimento. Sempre criar cada par início/expiração a partir do mesmo instante com precisão de milissegundos. `PENDING` com prazo vencido continua inválido na consulta mesmo antes de ser marcado `EXPIRED`. O índice parcial não emprega `now()`. Para abrir uma segunda versão, finalizar o registro pendente anterior na mesma transação.
- O confinamento do encadeamento ao mesmo e-mail canônico ou usuário é verificado sob trava no serviço. A FK protege a existência do antecessor, a unicidade impede bifurcação e o fluxo só associa predecessor já existente na criação; nenhum endpoint pode editar esse vínculo. A lista permitida de eventos controla `AuditLog.resourceKind` e `resourceId` e a FK da pessoa preserva a autoria/sujeito quando aplicáveis. Não existe vínculo polimórfico para autorizar operações funcionais.
- O privilégio da aplicação para escrita em tabelas de segurança e o privilégio de migration devem permanecer separados. A administração normal é obrigada a passar pelos serviços que respeitam as travas. Não há acessos SQL manuais para contornar a guarda. O usuário de runtime não deve editar o catálogo `Role`, `Permission`, `RolePermission` ou alterar/excluir auditoria quando o desenho de papéis de banco for aprovado.
- A transação persiste a versão e o evento. O transporte recebe o segredo transitório somente após commit. Resultado de entrega atualiza exclusivamente o UUID da versão enviada, sem alterar o estado de validade. Uma entrega atrasada pode trazer token já substituído, que permanecerá inválido. A confirmação do transporte significa aceitação da mensagem pelo transporte, e não entrega ao destinatário. Falha ou interrupção mantém o segredo fora do banco. Em caso de resultado incerto ou perda do envio em memória, classificar a versão como `UNKNOWN` e permitir nova emissão pelo fluxo autorizado e limitado. A decisão de janela de reconciliação e se existe garantia futura de entrega exigem revisão. Para recuperação, a resposta pública uniforme não espera resultado de SMTP.
- A remoção histórica de sessões expiradas ou revogadas pode usar lotes por índice, após aprovação da janela técnica; o log de identidade permanece fora da operação. A cadeia autorreferencial de recuperação não permite exclusão arbitrária de antecessor. Uma futura rotina aprovada remove apenas cadeias inteiras elegíveis em ordem inversa ou usa outra estratégia formalmente validada. O índice de limitação permite expurgar somente chaves após revalidação da expiração sob trava. A política definitiva de retenção de auditoria permanece pendente.

### Unicidade de equipes ativas — RT-SEC-03

RT-SEC-03 aprovou a unicidade. Definir a chave canônica no backend por trim, NFC, minúsculas independentes do locale e NFC final. Preservar a apresentação no campo `name`. `Team.nameNormalized` é obrigatório no Prisma; a unicidade parcial fica na migration PostgreSQL, sem `@unique` global. A mesma regra vale para criação e renomeação. Colisões entre equipes ativas retornam 409 genérico e o arquivamento permite novo uso do nome, preservando o histórico. [Contrato administrativo](AUTH_SECURITY_API_CONTRACTS.md#usuários-e-equipes)

## Concorrência por operação

| Operação | Protocolo transacional e efeito esperado |
|---|---|
| E-mail normalizado e cadastro | A mesma forma canônica é usada pelo serviço e por todos os índices. No cadastro, trave o convite, confirme que segue pendente, não expirou e corresponde ao destinatário. Grave `User`, marque o convite consumido e registre o evento na mesma transação. Se houver unicidade concorrente, a criação e o consumo são revertidos juntos. A interface pública não informa se a causa foi existência prévia de conta. O administrador inicial obedece à mesma unicidade. |
| Criar, reenviar ou revogar convite | Para reenvio e revogação, bloquear a versão existente e revalidar seu estado, autoridade do ator e destinatário. Para primeira emissão, o índice parcial decide colisões concorrentes sem exigir uma linha anterior. Substituir fecha a versão anterior e cria a seguinte na mesma transação. Somente o vencedor envia depois do commit. A possibilidade de aceitação concorrente é decidida pela mesma trava e pelo estado, nunca pelo sucesso do SMTP. |
| Emitir/consumir recuperação | Identifique o usuário ativo, bloqueie sua linha e revalide a elegibilidade. Feche o pendente anterior e persista o seguinte em uma transação. Em confirmação, consulte pelo digest e depois releia sob bloqueio do titular e da versão. Exigir `PENDING` e prazo válido antes de persistir senha nova e revogar todas as sessões em uma única transação. Qualquer falha de gravação desfaz também o consumo. |
| Sessões simultâneas e mudança de credencial | Validação observa a conta ativa e ambos os limites. Login associa o hash verificado à versão de credencial ainda vigente sob trava de usuário antes de criar sessão. Redefinição, desativação ou troca de senha bloqueiam o titular antes de escrever sessões, assim logins simultâneos não sobrevivem com credencial antiga. Na troca autenticada candidata, exige-se sessão atual válida dentro da transação, revogam-se as demais, e a sessão atual tem o digest e a versão de chave atualizados após a validação da senha. A rotação conserva a expiração absoluta da sessão atual, sem reiniciar o prazo. |
| Atividade, logout e revogação | Antes de renovar, confirmar ausência de revogação, conta ativa, tempo de inatividade menor que 60 minutos e tempo atual menor que o absoluto de 12 horas. Atualizar com guarda de estado e prazo e relógio monotônico por linha via `GREATEST`. Renovação só avança `lastActivityAt`. Logout ou revogação concorrente vence operações posteriores e não pode ser revertido por uma renovação concorrente. Para mutações sensíveis, revalidar sessão e autoridade na própria transação da escrita. |
| Último ADM e autorização imediata | Adquira trava consultiva transacional de chave fixa para autoridade administrativa antes das demais travas em bootstrap e em mutações que possam afetá-la. Use a mesma coordenação para mutações administrativas cuja autorização concorre com revogação. Releia estado e vínculos do ator/alvo e projete o resultado dentro da transação. DEC-SEC-06 e RT-SEC-04 exigem proteção em desativação, remoção de perfil, mudança de concessão ou imposição de restrição. As operações essenciais do predicado de administração efetiva estão para decisão no gate. Em nenhuma hipótese os perfis ou concessões da sessão substituem a leitura vigente após commit. |
| Administrador inicial | Sob a trava consultiva transacional da autoridade administrativa, verificar se já houve provisionamento inicial no histórico de identidade e se existe administrador. Em uma transação criar usuário, vínculo (com `grantedById` apontando ao usuário criado como referência técnica) e evento do tipo `LOCAL_OPERATOR`, com pessoa afetada explícita. Correlacionar o evento com a execução controlada, sem carregar senha ou segredo. Segunda execução encerra com resultado explícito e sem mutação de identidade. |
| Equipes e membros | Trave usuários por UUID em ordem estável quando necessário, depois a equipe. Releia o arquivamento e os vínculos de membresia antes da alteração. Bloqueie nova inclusão em equipe arquivada e preserve membros históricos. Operação concorrente em vínculo existente converge para uma relação; auditam-se apenas as mudanças efetivas. |
| Limites em múltiplos processos | Derive chaves da finalidade e dimensão e atualize todos os baldes pertinentes em ordem de chave. Podar instantes anteriores à janela, rejeitar no limite antes de autorizar o efeito e persistir o prazo pelo último evento ou reserva a expirar. Para login, separe tentativas por origem e falhas por conta. A proposta de reserva abaixo coordena concorrência e falhas durante a verificação de senha. |
| Retry, auditoria e transporte | Usar o primário do PostgreSQL e transações curtas. Uma ordem global candidata é guarda ADM, usuários ordenados, recurso específico, seguida de inserção de evento. Reservas de limite em unidade própria evitam introduzir reversão na ordem de locks. Usar retry limitado para conflito transitório com releitura e aplicar cada efeito uma vez. Erros de negócio esperados convergem pelo estado atual. SMTP, cookies ou qualquer resposta de sucesso só saem depois do commit. |

Para validação de concorrência, preparar duas conexões reais e barreiras no harness de PostgreSQL descartável. Cobrir duplicação de convite, reset concorrente, último ADM, revogação versus renovação e acesso revogado durante mutação. Inspecionar o estado confirmado por consulta independente. `READ COMMITTED` com releitura após as travas é o candidato para as operações descritas. Se uma operação mudar para `SERIALIZABLE`, trate explicitamente conflitos com releitura e repetição limitada da unidade transacional. [Travas no PostgreSQL 17](https://www.postgresql.org/docs/17/explicit-locking.html) · [Isolamento no PostgreSQL 17](https://www.postgresql.org/docs/17/transaction-iso.html)

### Reserva concorrente de tentativas de login

1. Na transação de admissão, obtenha as travas dos baldes de origem e de conta em ordem determinística. Conte a tentativa na origem. Na conta, remova falhas fora da janela de 15 minutos e descarte reservas vencidas. Autorize nova reserva somente se a soma de falhas vigentes e reservas vigentes for menor que cinco. O mesmo procedimento vale para identificador existente ou fictício. Salve em `pendingReservations` o UUID interno da reserva e seu prazo em UTC. A reserva fica fora do cookie, da resposta e do log.
2. Faça a verificação de credencial fora da transação. O prazo da reserva deve exceder o orçamento combinado da espera e do hash, dentro de um teto a confirmar tecnicamente. O tempo de admissão e o prazo da fila de verificação entram na medição. Uma falha ou encerramento prematuro do processo conserva a tentativa de origem e libera apenas a capacidade da conta após vencer a reserva.
3. Para finalizar, trave o titular quando existir e depois o balde da conta. Releia a reserva e o prazo com relógio do banco. Sem reserva viva, não crie sessão nem contabilize uma segunda falha. Resultado inválido troca a reserva por um instante de falha da conta. Resultado válido remove a reserva e cria a sessão e seu evento na mesma transação, após revalidar a versão da credencial e a conta ativa. Falhas anteriores permanecem até vencer a respectiva janela.
4. Limpe baldes quando todos os eventos e reservas perderem validade. Teste finalização atrasada, falha antes do commit, duplicata de finalização, cinco verificações concorrentes, mescla de sucesso e falha, identificador inexistente e continuidade após reinício. Mudança de chave de limitação deve respeitar janela de sobreposição ou migração dos baldes, a definir. A reserva evita durabilidade de segredo e não representa mudança do limite aprovado de cinco falhas em 15 minutos.
