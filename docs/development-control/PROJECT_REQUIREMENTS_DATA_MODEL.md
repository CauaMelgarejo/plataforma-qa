# Etapa 04 — Modelo físico proposto

**Estado:** revisão documental. O modelo e a migration são candidatos. As decisões de produto DEC-PRJ-01 a DEC-PRJ-30 permanecem aprovadas. Tipos, comprimentos, buckets, índices e mecanismos técnicos abaixo estão sujeitos à aprovação final. [Decisões aprovadas](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Modelo oficial](../04-architecture/DATABASE.md) · [Schema atual](../../apps/api/prisma/schema.prisma)

## Relações e limites de integração

~~~mermaid
erDiagram
  USER ||--o{ PROJECT : responsavel_e_autoria
  USER ||--o{ PROJECT_MEMBER : possui_vigencias
  PROJECT ||--o{ PROJECT_MEMBER : controla_acesso
  PROJECT ||--o{ PROJECT_TEAM : vincula
  TEAM ||--o{ PROJECT_TEAM : participa
  PROJECT_MEMBER ||--o{ PROJECT_PERMISSION : recebe
  PERMISSION ||--o{ PROJECT_PERMISSION : referencia_capacidade
  PROJECT ||--o{ PROJECT_MODULE : possui
  PROJECT_MODULE o|--o{ PROJECT_MODULE : pai
  PROJECT ||--o{ REQUIREMENT : possui
  PROJECT_MODULE o|--o{ REQUIREMENT : classifica
  REQUIREMENT ||--o{ REQUIREMENT_BUSINESS_RULE : estrutura
  REQUIREMENT ||--o{ REQUIREMENT_ACCEPTANCE_CRITERION : estrutura
  REQUIREMENT ||--o{ REQUIREMENT_HISTORY : preserva
  USER ||--o{ REQUIREMENT_HISTORY : autoria
  PROJECT ||--o{ PROJECT_SEQUENCE : numera_por_tipo
  USER ||--o{ AUDIT_LOG : autoria_tecnica
~~~

O diagrama omite FKs de autoria repetidas. Projeto referencia usuário existente como responsável principal. Vínculo de equipe é informativo e nunca entra na autorização. Cada vigência individual tem UUID próprio, e seus efeitos contextuais deixam de valer quando ela termina. Um novo vínculo começa sem os efeitos da vigência encerrada, proposta técnica a confirmar. Perfis e papéis continuam em UserRole. A marca de gestor no vínculo registra designação, enquanto o motor central reavalia se essa conta possui autoridade efetiva. [Autorização](PROJECT_REQUIREMENTS_PERMISSION_MATRIX.md)

AuditLog permanece como trilha técnica. A relação recurso/ID já utilizada é validada pelo serviço de origem. RequirementHistory guarda deltas funcionais somente de requisitos e seus itens na transação da escrita, com acesso pelo mesmo escopo de projeto. O vínculo futuro entre cenários e requisitos será N:M e deverá validar mesmo projeto em ambos os lados e preservar os UUIDs do requisito e dos itens quando houver referência. Nenhuma tabela de CASE integra a migration candidata.

## Dicionário e invariantes

Convenções físicas candidatas: **U** = UUID PostgreSQL, UUID novo com padrão do banco quando PK autônoma. **T** = timestamp com fuso e precisão de milissegundos, gerado no servidor. **?** = anulável, sem valor padrão. Os campos restantes são obrigatórios. FKs de identidade, autoria e domínio usam RESTRICT para update/delete. Associações encerradas recebem data/ator e permanecem consultáveis por quem tem autorização de histórico. Versões são técnicas para rejeitar versões obsoletas, sem versionamento manual.

| Entidade e finalidade | Campos e tipos candidatos, padrões e chaves | Unicidade, índices e integridade | Concorrência, ciclo de vida e histórico |
|---|---|---|---|
| Project · identidade e configuração | PK id U. code Varchar(16), name Varchar(120), nameKey Text, description? Text, primaryOwnerId U FK User, color? Varchar(7), icon? Varchar(64), maxModuleDepth SmallInt padrão 10, revision Int padrão 1, treeRevision Int padrão 1, createdAt T padrão now, createdById U FK User, updatedAt T padrão now, archivedAt? T e archivedById? U FK User. | code único inclusive arquivado. Índice parcial de nameKey quando ativo. Índices por responsável e lista autorizada; vínculos usam seu próprio índice de acesso. Autoria e data não vêm do cliente. Código e UUID estáveis. | Criação do projeto, vínculo de gestor do criador e evento na mesma transação. Mutação condicionada por revision. Arquivo lógico e reativação sob trava, com auditoria e conflito de nome. Responsável principal não concede acesso. Regras de elegibilidade e transferência em deliberação. |
| ProjectMember · vigências individuais | PK id U. projectId U FK Project, userId U FK User, isManager Bool falso, startedAt T padrão now, startedById U FK User, endedAt? T, endedById? U FK User. | Único ativo por projeto/usuário. Índices (userId, endedAt, projectId) para varredura de projetos afetados e (projectId, startedAt, id) para histórico. | 1:N vigências por par, no máximo uma aberta. Encerrar não apaga a vigência. Novo ingresso cria UUID com revisão de autoridade. Alteração e validação do último gestor no mesmo commit. |
| ProjectTeam · relação informativa de equipes | PK id U. projectId U FK Project, teamId U FK Team, linkedAt T padrão now, linkedById U FK User, unlinkedAt? T, unlinkedById? U FK User. | Único ativo por projeto/equipe. Índices (projectId, unlinkedAt, teamId), (teamId, unlinkedAt). | Vínculo e desvínculo auditados preservam episódios. A equipe continua com seu próprio ciclo de vida; o efeito de arquivá-la sobre a associação visível terá regra explícita. Sem herança de acesso. |
| ProjectPermission · efeito individual em uma vigência | PK id U. memberId U FK ProjectMember, permissionId U FK Permission, effect PermissionEffect ALLOW/DENY existente, setAt T padrão now, setById U FK User, endedAt? T, endedById? U FK User. | Um efeito vigente por par membro/capacidade. Índices (memberId, endedAt, permissionId), (permissionId, endedAt). Escopo decorre da vigência. O catálogo classifica operações de projeto e globais no motor. | Substituir efeito encerra o anterior e insere outro episódio dentro da transação. Vigência encerrada torna efeitos inertes. O mesmo bloqueio e motor verificam delegação, último gestor e conflitos. |
| ProjectModule · árvore | PK id U. projectId U FK Project, parentId? U, serial BigInt, name Varchar(120), nameKey Text, position Int, createdAt T padrão now, createdById U FK User, updatedAt T padrão now, archivedAt? T, archivedById? U FK User. | Únicos (projectId,id) e (projectId,serial). FK (projectId,parentId) → (projectId,id) assegura mesmo projeto. Índice parcial de nomes entre irmãos ativos inclusive raiz. Índice (projectId,parentId,archivedAt,position,id). | Criação, movimento, ordenação, limite, arquivo e reativação compartilham trava de Project e treeRevision. Sem cascata de exclusão ou de estado. Arquivar exige tratar os descendentes ativos. [Hierarquia](PROJECT_REQUIREMENTS_HIERARCHY_RULES.md) |
| Requirement · agregado funcional | PK id U. projectId U FK Project, moduleId? U, serial BigInt, title Varchar(180), description Text, priority RequirementPriority, revision Int padrão 1, lastRuleNumber Int padrão 0, lastCriterionNumber Int padrão 0, createdAt T padrão now, createdById U FK User, updatedAt T padrão now, archivedAt? T, archivedById? U FK User. | Únicos (projectId,serial) e (projectId,id). FK (projectId,moduleId) → ProjectModule; NULL equivale a requisito direto no projeto. Índices (projectId,archivedAt,moduleId,id) e (projectId,archivedAt,priority,id) para consulta/matriz. Não se pressupõe unicidade de título. | Arquivo lógico e reativação preservam relações. Atualizar requisito ou itens eleva a revision do agregado e grava histórico, com reavaliação de projeto e módulo. Contagem ativa filtra o próprio requisito e o projeto autorizado. |
| RequirementBusinessRule · regra estruturada | PK id U. requirementId U FK Requirement, itemNumber Int, title? Varchar(180), description Text, position Int, createdAt T padrão now, createdById U FK User, updatedAt T padrão now, archivedAt? T, archivedById? U FK User. | Único (requirementId,itemNumber), inclusive arquivados. Índice (requirementId,archivedAt,position,id). Escopo pelo requisito. Texto e UUID independentes de posição. | Edição e ordenação pelo agregado, aprovação da granularidade dos campos e política de item pendente. Retirada lógica mantém referências e valores anteriores no histórico. |
| RequirementAcceptanceCriterion · critério estruturado | PK id U. requirementId U FK Requirement, itemNumber Int, title? Varchar(180), description Text, position Int, createdAt T padrão now, createdById U FK User, updatedAt T padrão now, archivedAt? T, archivedById? U FK User. | Único (requirementId,itemNumber), inclusive arquivados. Índice (requirementId,archivedAt,position,id). Cardinalidade aceita zero critérios. | Mesma regra de concorrência dos itens. ID estável após mudança textual ou ordem. Retirada lógica não rompe futura referência de CASE. |
| RequirementHistory · eventos funcionais imutáveis | PK id U. requirementId U FK Requirement, revision Int, actorId U FK User, occurredAt T padrão now, event Varchar(40), changes JsonB, correlationId U. | Único (requirementId,revision) e índice de correlação. Lista por revisão DESC com cursor. changes tipado pelo serviço, com chaves do domínio e representações anteriores/atuais mínimas. | Uma linha por revisão alteradora, incluindo alterações em itens, com agrupamento de deltas do comando. Registros append-only. Reverter a transação se histórico ou auditoria obrigatória falhar. |
| ProjectSequence · contador por tipo | PK (projectId U FK Project, kind ProjectSequenceKind). lastNumber BigInt, inicia pelo primeiro INSERT em 1. | Chave composta basta. Valor positivo. Dois tipos iniciais MODULE e REQUIREMENT. | Incremento atômico na transação de criação. Arquivar ou reativar nunca muda ou reaproveita contador. Falhas de transação revertem a reserva. |

### Campos e validação

| Campo ou grupo | Detalhamento para revisão |
|---|---|
| Nome de projeto e módulo | RT-PRJ-16 aprova remover espaços das extremidades e comparar sem distinguir caixa. Preservar acentos e espaços internos. Comprimento candidato de 1–120 caracteres significativos. Fixar algoritmo de caixa, locale e vetores de teste para uma chave comparável estável antes da migration. Identidade e normalização de equipes da Etapa 03 permanecem como aprovadas naquela etapa. |
| Código imutável do projeto | Proposta: 2–16 caracteres ASCII, trim, maiúsculas, começa com letra e aceita somente A–Z e 0–9. Emitir erro de validação em edição que inclua code. Índice único global inclusive histórico. Proteção SQL candidata impede escrita acidental fora do serviço. Formato final e comprimento dependem do gate. |
| Projeto: descrição, cor e ícone | Campos opcionais. Proposta: descrição texto simples até 4.000 caracteres, cor #RRGGBB, ícone como chave de lista Lucide aprovada, sem URL ou SVG arbitrário. A cor nunca é único sinal de estado. |
| Projeto: responsável, equipes e membros | Validar UUID e visibilidade na seleção. Responsável é obrigatório na criação e armazenado por FK. Equipes e membros têm listas opcionais e podem ser mantidos por operações próprias. Critérios do responsável elegível, vínculo obrigatório do responsável e gestão em arquivo ficam para deliberação. |
| Módulo | Pai opcional e do próprio projeto, raiz é nível 1. Nome e ordenação seguem a hierarquia. Não se presume descrição obrigatória. Proposta de limite por projeto: 1–30, padrão 10. |
| Requisito | Título não vazio até 180 caracteres e descrição texto simples até 12.000, limites propostos. O projeto vem do caminho autorizado, o módulo é opcional. Prioridades BAIXA/MEDIA/ALTA/CRITICA persistidas por enum, interface com acentos. GATE-PRJ-04 fixa MEDIA no cadastro quando omitida e rejeita entrada inválida explícita. Nenhum critério no cadastro é válido. |
| Itens do requisito | Proposta de título opcional de até 180 caracteres e descrição obrigatória como texto simples de 1–4.000 caracteres significativos. itemNumber é gerado e somente leitura. Números e UUID estáveis por tipo e requisito, posição manual e remoção lógica. Validar essa granularidade no gate, pois a aprovação estabelece estrutura, sem determinar todos os campos. |
| Estados e datas | “Ativo” deriva de archivedAt nulo e “Arquivado” de data preenchida, sem terceiro estado persistido. archivedById acompanha archivedAt. Um evento de reativação registra a transição e restaura o estado atual. Usar o relógio do banco obtido após travas para ordem causal das alterações. Atualizações SQL diretas devem preencher updatedAt. |

### Identificadores e isolamento

O serial ordinal é emitido por projeto e tipo. A apresentação candidata compõe CODE + tipo + número decimal preenchido até quatro posições mínimas, como ERP-REQ-0001 e ERP-MOD-0001. A largura não trunca ordinais maiores. O prefixo do projeto é estável e os códigos persistidos são consultáveis via par do identificador de projeto e serial. Uma decisão posterior pode materializar a string para busca sem alterar a identidade. Propor representação do número como string no DTO ou devolver apenas o código visual, evitando serialização implícita de BigInt.

Atribuir número via UPSERT em ProjectSequence e inserir o objeto na mesma transação. O segundo escritor espera pelo contador. Rollback não publica o número. Uma resposta perdida após commit não autoriza reaproveitar código, e uma repetição deve se apoiar na semântica de idempotência aprovada, sem prometer sequência sem lacunas. Para subitens, a proposta usa contadores de item no requisito, independentes dos seriais do projeto e incrementados sob a trava do agregado. O recorte não usa MAX+1. Ordem manual não é identidade.

FK composta garante integridade de escrita para módulo pai e módulo de requisito, mas não substitui autorização de leitura. Sem vincular autorização a nomes, papéis vindos do cliente, ou roteamento do BFF. A queda de acesso é imediata por reavaliação da sessão, vínculo e escopo no NestJS. A guarda de último ADM existente permanece independente da guarda de projetos, ambas reavaliadas no mesmo commit quando a operação as afeta.

## Prisma candidato

Abaixo, fragmento aditivo para discussão. Relações inversas a incluir nas entidades existentes: User recebe arrays correspondentes a todas as relações nomeadas neste bloco. Team recebe projectLinks e Permission recebe projectEffects. Para as FKs de fronteira de projeto, o fragmento usa relações simples com UUID global e a migration candidata acrescenta FKs compostas; revisar introspecção e drift antes de decidir se o schema final representa diretamente essas relações compostas. Os índices especializados e checks constam da migration. A configuração do generator e o adapter existentes permanecem.

~~~prisma
enum RequirementPriority {
  BAIXA
  MEDIA
  ALTA
  CRITICA
}

enum ProjectSequenceKind {
  MODULE
  REQUIREMENT
}

model Project {
  id             String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  code           String   @unique @db.VarChar(16)
  name           String   @db.VarChar(120)
  nameKey        String
  description    String?
  primaryOwnerId String   @db.Uuid
  color          String?  @db.VarChar(7)
  icon           String?  @db.VarChar(64)
  maxModuleDepth Int      @default(10) @db.SmallInt
  revision       Int      @default(1)
  treeRevision   Int      @default(1)
  createdAt      DateTime @default(now()) @db.Timestamptz(3)
  updatedAt      DateTime @default(now()) @updatedAt @db.Timestamptz(3)
  createdById    String   @db.Uuid
  archivedAt     DateTime? @db.Timestamptz(3)
  archivedById   String?  @db.Uuid

  primaryOwner User @relation("ProjectOwner", fields: [primaryOwnerId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  createdBy    User @relation("ProjectCreator", fields: [createdById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  archivedBy   User? @relation("ProjectArchiver", fields: [archivedById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  members      ProjectMember[]
  teamLinks    ProjectTeam[]
  modules      ProjectModule[]
  requirements Requirement[]
  sequences    ProjectSequence[]

  @@index([primaryOwnerId])
  @@index([archivedAt, nameKey, id])
}

model ProjectMember {
  id          String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  projectId   String    @db.Uuid
  userId      String    @db.Uuid
  isManager   Boolean   @default(false)
  startedAt   DateTime  @default(now()) @db.Timestamptz(3)
  startedById String    @db.Uuid
  endedAt     DateTime? @db.Timestamptz(3)
  endedById   String?   @db.Uuid

  project   Project @relation(fields: [projectId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  user      User @relation("ProjectMemberOwner", fields: [userId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  startedBy User @relation("ProjectMemberStarter", fields: [startedById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  endedBy   User? @relation("ProjectMemberEnder", fields: [endedById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  effects   ProjectPermission[]

  @@index([userId, endedAt, projectId])
  @@index([projectId, startedAt, id])
}

model ProjectTeam {
  id           String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  projectId    String    @db.Uuid
  teamId       String    @db.Uuid
  linkedAt     DateTime  @default(now()) @db.Timestamptz(3)
  linkedById   String    @db.Uuid
  unlinkedAt   DateTime? @db.Timestamptz(3)
  unlinkedById String?   @db.Uuid

  project    Project @relation(fields: [projectId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  team       Team @relation(fields: [teamId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  linkedBy   User @relation("ProjectTeamLinker", fields: [linkedById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  unlinkedBy User? @relation("ProjectTeamUnlinker", fields: [unlinkedById], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@index([projectId, unlinkedAt, teamId])
  @@index([teamId, unlinkedAt])
}

model ProjectPermission {
  id           String           @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  memberId     String           @db.Uuid
  permissionId String           @db.Uuid
  effect       PermissionEffect
  setAt        DateTime         @default(now()) @db.Timestamptz(3)
  setById      String           @db.Uuid
  endedAt      DateTime?        @db.Timestamptz(3)
  endedById    String?          @db.Uuid

  member     ProjectMember @relation(fields: [memberId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  permission Permission @relation(fields: [permissionId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  setBy      User @relation("ProjectEffectSetter", fields: [setById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  endedBy    User? @relation("ProjectEffectEnder", fields: [endedById], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@index([memberId, endedAt, permissionId])
  @@index([permissionId, endedAt])
}

model ProjectModule {
  id           String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  projectId    String    @db.Uuid
  parentId     String?   @db.Uuid
  serial       BigInt
  name         String    @db.VarChar(120)
  nameKey      String
  position     Int
  createdAt    DateTime  @default(now()) @db.Timestamptz(3)
  updatedAt    DateTime  @default(now()) @updatedAt @db.Timestamptz(3)
  createdById  String    @db.Uuid
  archivedAt   DateTime? @db.Timestamptz(3)
  archivedById String?   @db.Uuid

  project      Project @relation(fields: [projectId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  parent       ProjectModule? @relation("ProjectModuleTree", fields: [parentId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  children     ProjectModule[] @relation("ProjectModuleTree")
  requirements Requirement[]
  createdBy    User @relation("ProjectModuleCreator", fields: [createdById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  archivedBy   User? @relation("ProjectModuleArchiver", fields: [archivedById], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@unique([projectId, id])
  @@unique([projectId, serial])
  @@index([projectId, parentId, archivedAt, position, id])
}

model Requirement {
  id              String              @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  projectId       String              @db.Uuid
  moduleId        String?             @db.Uuid
  serial          BigInt
  title           String              @db.VarChar(180)
  description     String
  priority        RequirementPriority @default(MEDIA)
  revision        Int                 @default(1)
  lastRuleNumber  Int                 @default(0)
  lastCriterionNumber Int             @default(0)
  createdAt       DateTime            @default(now()) @db.Timestamptz(3)
  updatedAt       DateTime            @default(now()) @updatedAt @db.Timestamptz(3)
  createdById     String              @db.Uuid
  archivedAt      DateTime?           @db.Timestamptz(3)
  archivedById    String?             @db.Uuid

  project    Project @relation(fields: [projectId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  module     ProjectModule? @relation(fields: [moduleId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  createdBy  User @relation("RequirementCreator", fields: [createdById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  archivedBy User? @relation("RequirementArchiver", fields: [archivedById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  rules      RequirementBusinessRule[]
  criteria   RequirementAcceptanceCriterion[]
  history    RequirementHistory[]

  @@unique([projectId, id])
  @@unique([projectId, serial])
  @@index([projectId, archivedAt, moduleId, id])
  @@index([projectId, archivedAt, priority, id])
}

model RequirementBusinessRule {
  id           String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  requirementId String   @db.Uuid
  itemNumber   Int
  title        String?    @db.VarChar(180)
  description  String
  position     Int
  createdAt    DateTime  @default(now()) @db.Timestamptz(3)
  updatedAt    DateTime  @default(now()) @updatedAt @db.Timestamptz(3)
  createdById  String    @db.Uuid
  archivedAt   DateTime? @db.Timestamptz(3)
  archivedById String?   @db.Uuid

  requirement Requirement @relation(fields: [requirementId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  createdBy   User @relation("RequirementRuleCreator", fields: [createdById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  archivedBy  User? @relation("RequirementRuleArchiver", fields: [archivedById], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@unique([requirementId, itemNumber])
  @@index([requirementId, archivedAt, position, id])
}

model RequirementAcceptanceCriterion {
  id            String    @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  requirementId String    @db.Uuid
  itemNumber    Int
  title         String?    @db.VarChar(180)
  description   String
  position      Int
  createdAt     DateTime  @default(now()) @db.Timestamptz(3)
  updatedAt     DateTime  @default(now()) @updatedAt @db.Timestamptz(3)
  createdById   String    @db.Uuid
  archivedAt    DateTime? @db.Timestamptz(3)
  archivedById  String?   @db.Uuid

  requirement Requirement @relation(fields: [requirementId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  createdBy   User @relation("RequirementCriterionCreator", fields: [createdById], references: [id], onDelete: Restrict, onUpdate: Restrict)
  archivedBy  User? @relation("RequirementCriterionArchiver", fields: [archivedById], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@unique([requirementId, itemNumber])
  @@index([requirementId, archivedAt, position, id])
}

model RequirementHistory {
  id            String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  requirementId String   @db.Uuid
  revision      Int
  actorId       String   @db.Uuid
  occurredAt    DateTime @default(now()) @db.Timestamptz(3)
  event         String   @db.VarChar(40)
  changes       Json     @db.JsonB
  correlationId String   @db.Uuid

  requirement Requirement @relation(fields: [requirementId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  actor       User @relation("RequirementHistoryActor", fields: [actorId], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@unique([requirementId, revision])
  @@index([correlationId])
}

model ProjectSequence {
  projectId  String @db.Uuid
  kind       ProjectSequenceKind
  lastNumber BigInt
  project    Project @relation(fields: [projectId], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@id([projectId, kind])
}
~~~

## Migration candidata — aplicação futura condicionada

### DDL aditivo candidato

Este DDL pressupõe as tabelas User, Team, Permission e o tipo PermissionEffect da Etapa 03. Revisar a equivalência com o DDL produzido pelo Prisma após autorização. A versão abaixo é um rascunho documental sem execução.

~~~sql
CREATE TYPE "RequirementPriority" AS ENUM ('BAIXA', 'MEDIA', 'ALTA', 'CRITICA');
CREATE TYPE "ProjectSequenceKind" AS ENUM ('MODULE', 'REQUIREMENT');

CREATE TABLE "Project" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "code" varchar(16) NOT NULL,
  "name" varchar(120) NOT NULL,
  "nameKey" text NOT NULL,
  "description" text,
  "primaryOwnerId" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "color" varchar(7),
  "icon" varchar(64),
  "maxModuleDepth" smallint NOT NULL DEFAULT 10,
  "revision" integer NOT NULL DEFAULT 1,
  "treeRevision" integer NOT NULL DEFAULT 1,
  "createdAt" timestamptz(3) NOT NULL DEFAULT now(),
  "updatedAt" timestamptz(3) NOT NULL DEFAULT now(),
  "createdById" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "archivedAt" timestamptz(3),
  "archivedById" uuid REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);
CREATE UNIQUE INDEX "Project_code_key" ON "Project" ("code");
CREATE INDEX "Project_primaryOwnerId_idx" ON "Project" ("primaryOwnerId");
CREATE INDEX "Project_archivedAt_nameKey_id_idx" ON "Project" ("archivedAt", "nameKey", "id");

CREATE TABLE "ProjectMember" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "projectId" uuid NOT NULL REFERENCES "Project" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "userId" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "isManager" boolean NOT NULL DEFAULT false,
  "startedAt" timestamptz(3) NOT NULL DEFAULT now(),
  "startedById" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "endedAt" timestamptz(3),
  "endedById" uuid REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);
CREATE INDEX "ProjectMember_userId_endedAt_projectId_idx" ON "ProjectMember" ("userId", "endedAt", "projectId");
CREATE INDEX "ProjectMember_projectId_startedAt_id_idx" ON "ProjectMember" ("projectId", "startedAt", "id");

CREATE TABLE "ProjectTeam" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "projectId" uuid NOT NULL REFERENCES "Project" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "teamId" uuid NOT NULL REFERENCES "Team" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "linkedAt" timestamptz(3) NOT NULL DEFAULT now(),
  "linkedById" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "unlinkedAt" timestamptz(3),
  "unlinkedById" uuid REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);
CREATE INDEX "ProjectTeam_projectId_unlinkedAt_teamId_idx" ON "ProjectTeam" ("projectId", "unlinkedAt", "teamId");
CREATE INDEX "ProjectTeam_teamId_unlinkedAt_idx" ON "ProjectTeam" ("teamId", "unlinkedAt");

CREATE TABLE "ProjectModule" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "projectId" uuid NOT NULL REFERENCES "Project" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "parentId" uuid REFERENCES "ProjectModule" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "serial" bigint NOT NULL,
  "name" varchar(120) NOT NULL,
  "nameKey" text NOT NULL,
  "position" integer NOT NULL,
  "createdAt" timestamptz(3) NOT NULL DEFAULT now(),
  "updatedAt" timestamptz(3) NOT NULL DEFAULT now(),
  "createdById" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "archivedAt" timestamptz(3),
  "archivedById" uuid REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);
CREATE UNIQUE INDEX "ProjectModule_projectId_id_key" ON "ProjectModule" ("projectId", "id");
CREATE UNIQUE INDEX "ProjectModule_projectId_serial_key" ON "ProjectModule" ("projectId", "serial");
CREATE INDEX "ProjectModule_projectId_parentId_archivedAt_position_id_idx" ON "ProjectModule" ("projectId", "parentId", "archivedAt", "position", "id");

CREATE TABLE "ProjectSequence" (
  "projectId" uuid NOT NULL REFERENCES "Project" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "kind" "ProjectSequenceKind" NOT NULL,
  "lastNumber" bigint NOT NULL,
  PRIMARY KEY ("projectId", "kind")
);

CREATE TABLE "ProjectPermission" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "memberId" uuid NOT NULL REFERENCES "ProjectMember" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "permissionId" uuid NOT NULL REFERENCES "Permission" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "effect" "PermissionEffect" NOT NULL,
  "setAt" timestamptz(3) NOT NULL DEFAULT now(),
  "setById" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "endedAt" timestamptz(3),
  "endedById" uuid REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);
CREATE INDEX "ProjectPermission_memberId_endedAt_permissionId_idx" ON "ProjectPermission" ("memberId", "endedAt", "permissionId");
CREATE INDEX "ProjectPermission_permissionId_endedAt_idx" ON "ProjectPermission" ("permissionId", "endedAt");

CREATE TABLE "Requirement" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "projectId" uuid NOT NULL REFERENCES "Project" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "moduleId" uuid REFERENCES "ProjectModule" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "serial" bigint NOT NULL,
  "title" varchar(180) NOT NULL,
  "description" text NOT NULL,
  "priority" "RequirementPriority" NOT NULL DEFAULT 'MEDIA',
  "revision" integer NOT NULL DEFAULT 1,
  "lastRuleNumber" integer NOT NULL DEFAULT 0,
  "lastCriterionNumber" integer NOT NULL DEFAULT 0,
  "createdAt" timestamptz(3) NOT NULL DEFAULT now(),
  "updatedAt" timestamptz(3) NOT NULL DEFAULT now(),
  "createdById" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "archivedAt" timestamptz(3),
  "archivedById" uuid REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);
CREATE UNIQUE INDEX "Requirement_projectId_id_key" ON "Requirement" ("projectId", "id");
CREATE UNIQUE INDEX "Requirement_projectId_serial_key" ON "Requirement" ("projectId", "serial");
CREATE INDEX "Requirement_projectId_archivedAt_moduleId_id_idx" ON "Requirement" ("projectId", "archivedAt", "moduleId", "id");
CREATE INDEX "Requirement_projectId_archivedAt_priority_id_idx" ON "Requirement" ("projectId", "archivedAt", "priority", "id");

CREATE TABLE "RequirementBusinessRule" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "requirementId" uuid NOT NULL REFERENCES "Requirement" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "itemNumber" integer NOT NULL,
  "title" varchar(180),
  "description" text NOT NULL,
  "position" integer NOT NULL,
  "createdAt" timestamptz(3) NOT NULL DEFAULT now(),
  "updatedAt" timestamptz(3) NOT NULL DEFAULT now(),
  "createdById" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "archivedAt" timestamptz(3),
  "archivedById" uuid REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);
CREATE UNIQUE INDEX "RequirementBusinessRule_requirementId_itemNumber_key" ON "RequirementBusinessRule" ("requirementId", "itemNumber");
CREATE INDEX "RequirementBusinessRule_requirementId_archivedAt_position_i_idx" ON "RequirementBusinessRule" ("requirementId", "archivedAt", "position", "id");

CREATE TABLE "RequirementAcceptanceCriterion" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "requirementId" uuid NOT NULL REFERENCES "Requirement" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "itemNumber" integer NOT NULL,
  "title" varchar(180),
  "description" text NOT NULL,
  "position" integer NOT NULL,
  "createdAt" timestamptz(3) NOT NULL DEFAULT now(),
  "updatedAt" timestamptz(3) NOT NULL DEFAULT now(),
  "createdById" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "archivedAt" timestamptz(3),
  "archivedById" uuid REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);
CREATE UNIQUE INDEX "RequirementAcceptanceCriterion_requirementId_itemNumber_key" ON "RequirementAcceptanceCriterion" ("requirementId", "itemNumber");
CREATE INDEX "RequirementAcceptanceCriterion_requirementId_archivedAt_pos_idx" ON "RequirementAcceptanceCriterion" ("requirementId", "archivedAt", "position", "id");

CREATE TABLE "RequirementHistory" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "requirementId" uuid NOT NULL REFERENCES "Requirement" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "revision" integer NOT NULL,
  "actorId" uuid NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  "occurredAt" timestamptz(3) NOT NULL DEFAULT now(),
  "event" varchar(40) NOT NULL,
  "changes" jsonb NOT NULL,
  "correlationId" uuid NOT NULL
);
CREATE UNIQUE INDEX "RequirementHistory_requirementId_revision_key" ON "RequirementHistory" ("requirementId", "revision");
CREATE INDEX "RequirementHistory_correlationId_idx" ON "RequirementHistory" ("correlationId");
~~~

### Restrições adicionais candidatas

A segunda parte complementa as tabelas e índices acima. Para a implementação, revisar o conjunto em uma migration ordenada e atômica, preservando a migration anterior e a conta de escrita separada. Não adicionar seed de autorização antes da revisão do catálogo por escopo.

~~~sql
CREATE UNIQUE INDEX "Project_active_name_key"
  ON "Project" ("nameKey") WHERE "archivedAt" IS NULL;
CREATE UNIQUE INDEX "ProjectMember_active_pair"
  ON "ProjectMember" ("projectId", "userId") WHERE "endedAt" IS NULL;
CREATE UNIQUE INDEX "ProjectTeam_active_pair"
  ON "ProjectTeam" ("projectId", "teamId") WHERE "unlinkedAt" IS NULL;
CREATE UNIQUE INDEX "ProjectPermission_active_pair"
  ON "ProjectPermission" ("memberId", "permissionId") WHERE "endedAt" IS NULL;
CREATE UNIQUE INDEX "ProjectModule_active_sibling_name"
  ON "ProjectModule" ("projectId", "parentId", "nameKey")
  NULLS NOT DISTINCT WHERE "archivedAt" IS NULL;

ALTER TABLE "ProjectModule" ADD CONSTRAINT "ProjectModule_same_project_parent"
  FOREIGN KEY ("projectId", "parentId") REFERENCES "ProjectModule" ("projectId", "id")
  ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "Requirement" ADD CONSTRAINT "Requirement_same_project_module"
  FOREIGN KEY ("projectId", "moduleId") REFERENCES "ProjectModule" ("projectId", "id")
  ON DELETE RESTRICT ON UPDATE RESTRICT;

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
ALTER TABLE "ProjectPermission"
  ADD CONSTRAINT "ProjectPermission_end_pair" CHECK (("endedAt" IS NULL) = ("endedById" IS NULL)),
  ADD CONSTRAINT "ProjectPermission_chronology" CHECK ("endedAt" >= "setAt");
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
~~~

**Rotina candidata de emissão**, executada futuramente pelo serviço na mesma transação de criação, antes da inserção de módulo/requisito. Usar parâmetros no Prisma. Não expor SQL ou mensagens de constraint ao cliente.

~~~sql
INSERT INTO "ProjectSequence" ("projectId", "kind", "lastNumber")
VALUES ($1::uuid, $2::"ProjectSequenceKind", 1)
ON CONFLICT ("projectId", "kind") DO UPDATE
  SET "lastNumber" = "ProjectSequence"."lastNumber" + 1
RETURNING "lastNumber";
~~~

**Privilégios e catálogo:** acrescentar ao papel já separado de runtime apenas SELECT/INSERT em RequirementHistory, sem update/delete/truncate nem herança que reintroduza esses poderes. A migration futura deve aplicar privilégios por nome de papel definido pelo ambiente autorizado, preservando o proprietário de migrations. O catálogo físico Permission é compartilhado. O avaliador global hoje filtra códigos pela lista administrativeCodes e limita ALLOW individual à allowlist de convites. Não há classificação de escopo no registro persistido selecionado. Seed de permissões depende da matriz aprovada e da classificação inequívoca global/contextual no motor e nas operações de administração, preservando a projeção global atual. [Avaliador atual](../../apps/api/src/administration/authorization.ts)

### Protocolo de transações

Para mutações de autoridade e criação de projeto, obter primeiro a trava administrativa existente, depois linhas de Project afetadas em ordem de UUID e, por fim, travar o agregado ou contador quando necessário. A transação já detentora da trava de Project não solicita a trava global depois. A criação de projeto participa da mesma trava global para que a desativação do criador não possa descobrir projetos afetados antes da confirmação do novo vínculo. Reativação e transferência também guardam a autoridade final sob o protocolo.

Em escritas puramente de domínio, a proposta é travar Project e reavaliar autorização antes de persistir. As alterações de autoridade concorrentes obtêm a mesma trava de Project. Mutações globais de perfil, efeito ou desativação descobrem e travam os projetos impactados antes de verificar as administrações finais. Usar commit conjunto para subitens, histórico e auditoria. Conflito de unicidade, versão, serialização ou deadlock termina com erro sanitizado ou retentativa curta quando a operação é comprovadamente segura. Uma versão obsoleta nunca produz sobrescrita silenciosa.

Proposta alinhada ao serviço administrativo: Read Committed para os escritores serializados, com leituras que determinam a mutação feitas após obter a trava correspondente. Para snapshots anteriores à espera, tratar conflitos e repetir a transação inteira quando seguro. Project.revision controla edição geral, estado e mudanças de membros/equipes/permissões. Project.treeRevision controla módulos, ordenação e profundidade. Mudar profundidade incrementa ambas as revisões. Requirement.revision controla o agregado, itens e contadores. Operação condicional repetida com revisão obsoleta segue a convenção de conflito do contrato ou uma chave de idempotência explicitamente aprovada, sem repetir a auditoria de sucesso.

**Validação futura:** preparar schema revisado, revisar DDL gerado e complementar, verificar drift do Prisma na versão instalada, comparar migrations em PostgreSQL descartável, validar FKs compostas com valores nulos e referências de outro projeto, testar concorrência dos contadores e transições e revisar privilégios do histórico e do AuditLog. Em falha antes da aplicação, descartar somente o candidato. Após aplicação em alvo descartável, validar rollback transacional e recuperação. Uma correção após introdução de dados deverá ser aditiva e preservar o histórico, com aprovação própria para qualquer operação destrutiva. [PostgreSQL 17 — constraints](https://www.postgresql.org/docs/17/ddl-constraints.html) · [PostgreSQL 17 — INSERT](https://www.postgresql.org/docs/17/sql-insert.html) · [Prisma v7 — migrations customizadas](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/unsupported-database-features)

## Parecer de dados

O modelo é coerente com a separação de vigência, autoridade, equipes informativas, identidade visual estável e histórico. Revisão técnica é favorável a prosseguir para deliberação. São condições para abrir implementação: fechar elegibilidade do responsável, predicado do gestor e catálogo de escopo, confirmar o conjunto ativo/histórico na redução de profundidade e os casos de reativação, consolidar DTOs e revisar o SQL completo gerado após a aprovação. Nenhuma validação de banco, Prisma ou migration foi executada.

## Impacto da aprovação complementar no modelo candidato

**GATE-PRJ-02/04.** Criar vínculo inicial do responsável distinto do criador somente mediante associação explicitamente confirmada, em transação com a criação e após avaliar gestão de membros do criador no novo projeto. O vínculo do responsável é ordinário e segue a matriz. No estado ativo, as guardas de encerramento de vínculo e desativação consultam todas as responsabilidades afetadas sob a ordem de travas comum. Na reativação, a regularização do responsável exige as duas capacidades efetivas e persistência no mesmo commit, com sucessor ativo/vinculado. A prioridade omitida na criação recebe MEDIA. Edição de prioridade incrementa a revisão e produz histórico conforme o agregado.

**GATE-PRJ-01.** Acrescentar uma entidade dedicada ao consumo de recuperação. As dez tabelas anteriores continuam candidatas. A décima primeira tabela tem como finalidade registrar a autorização usada e garantir unicidade/consumo atômico, sem um módulo genérico de aprovações. O registro só é criado no commit que recompõe a gestão. Guardar justificativa em dado protegido, resumo criptográfico do artefato e referências. O artefato, a assinatura e a chave privada não integram a trilha técnica. Um UUID consumido não é reciclado.

| Campo ou relação | Modelo candidato |
|---|---|
| Identificação e restrições | `authorizationId` UUID (PK), fornecido pela autorização assinada. `issuerKeyId` identifica a chave pública confiável, `payloadDigest` é SHA-256 dos bytes assinados. |
| Escopo e autoria | `projectId` UUID FK Project, `executorId` e `recipientId` UUID FKs User com RESTRICT. `justification` guarda a justificativa coberta pela prova. |
| Tempo e correlação | `issuedAt`, `expiresAt` e `consumedAt` em timestamptz(3), `correlationId` UUID. O relógio do banco, lido após travas, deve satisfazer `issuedAt <= consumedAt < expiresAt`. Índice para histórico interno por projeto/data. |
| Concorrência e conservação | Guardas sob ordem global → projeto. Inserir antes do commit da mutação restrita, ligado ao mesmo sucesso em AuditLog. Tratar duplicidade, último gestor já recomposto ou expiração sem segundo efeito. Runtime com SELECT/INSERT nesse registro, sem escrita retroativa e sem endpoint de consulta. |

~~~prisma
model ProjectRecoveryAuthorization {
  authorizationId String   @id @db.Uuid
  projectId       String   @db.Uuid
  executorId      String   @db.Uuid
  recipientId     String   @db.Uuid
  issuerKeyId     String   @db.VarChar(64)
  payloadDigest   String   @db.Char(64)
  justification   String
  issuedAt        DateTime @db.Timestamptz(3)
  expiresAt       DateTime @db.Timestamptz(3)
  consumedAt      DateTime @db.Timestamptz(3)
  correlationId   String   @db.Uuid

  project   Project @relation(fields: [projectId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  executor  User    @relation("ProjectRecoveryExecutor", fields: [executorId], references: [id], onDelete: Restrict, onUpdate: Restrict)
  recipient User    @relation("ProjectRecoveryRecipient", fields: [recipientId], references: [id], onDelete: Restrict, onUpdate: Restrict)

  @@index([projectId, consumedAt])
}
~~~

Incluir relações inversas em Project e User. O DDL gerado deve preservar as FKs, o índice e o PK; acrescentar no draft `CHECK ("issuedAt" <= "consumedAt" AND "consumedAt" < "expiresAt")` e o default `MEDIA` para a prioridade. A implementação, a aplicação física e a prova de drift permanecem no lote de dados autorizado.

**GATE-PRJ-03.** O desenho das concessões ordinárias permanece separado do escopo global e do consumo de autorização de recuperação. O provisionamento das capacidades especiais depende do reteste do gate. [Autorização e fronteira REST](PROJECT_REQUIREMENTS_API_CONTRACTS.md#impacto-da-aprovação-complementar-na-fronteira)

## Modelo físico vigente — RBAC

[Schema Prisma](../../apps/api/prisma/schema.prisma) e [SQL vigente](../../apps/api/prisma/migrations/20261204000200_projects_requirements/migration.sql) preservam 13 entidades de identidade e acrescentam nove: Project, ProjectMember, ProjectTeam, ProjectModule, Requirement, RequirementBusinessRule, RequirementAcceptanceCriterion, RequirementHistory e ProjectSequence. As FKs compostas protegem o escopo da árvore e dos requisitos. Unicidade parcial preserva vínculos vigentes, nomes elegíveis e ordenação. Revisões e transações cercam mutações concorrentes. RequirementHistory só admite inserção e consulta.

O rascunho anterior foi preservado em [evidência histórica](evidencias/projects/20261204000200_projects_requirements.pre-rbac.sql.txt). As quatro tabelas excepcionais propostas (ProjectPermission, ProjectGlobalRestriction, ProjectSpecialAuthority, ProjectRecoveryAuthorization) ficaram de fora. Nenhum acesso é derivado de uma exceção legada.
