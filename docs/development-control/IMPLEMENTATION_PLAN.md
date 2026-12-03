# GATE 00 e GATE 01 — Fundação técnica

Data: 03/12/2026. Plano aprovado em 03/12/2026 para implementação da Etapa 01. As versões abaixo registram as candidatas no GATE 01. As versões efetivas e as verificações constam do [relatório de implementação](FOUNDATION_REPORT.md). A baseline funcional e os identificadores oficiais estão em [escopo](../01-product/SCOPE.md), [decisões](../06-development/DECISIONS.md), [plano](../06-development/DEVELOPMENT_PLAN.md) e [rastreabilidade](../05-quality/TRACEABILITY.md). O prompt mestre fornecido nesta sessão define CA-FUND-001 a CA-FUND-024.

## GATE 00 — Inventário e diagnóstico

Lidos integralmente 42 arquivos oficiais. O prompt mestre anexado também foi lido.

| Local | Documentos lidos |
|---|---|
| Raiz | AGENTS.md, README.md |
| docs/01-product | PRODUCT.md, SCOPE.md |
| docs/02-business | BUSINESS_RULES.md, METRICS.md, PERMISSIONS.md, SLA_RULES.md, WORKFLOWS.md |
| docs/02-business/modules | ACL, AUD, AUTH, BOARD, BUG, CASE, DATA, EVID, EXEC, EXP, IMP, IMPORT, LIB, MET, PLAN, PRJ, REP, REQ, RET, SLA, TIME, WORK (todos .md) |
| docs/03-design | UX.md |
| docs/04-architecture | API_CONTRACTS.md, ARCHITECTURE.md, DATABASE.md, SECURITY_STORAGE.md |
| docs/05-quality | TEST_STRATEGY.md, TRACEABILITY.md |
| docs/06-development | DECISIONS.md, DEVELOPMENT_PLAN.md |
| docs/07-ai-governance | MASTER_PROMPT.md |
| docs/08-sources | ORIGINAL.md |

A pasta inicial Qa contém apenas Plataforma_QA, cujo conteúdo inicial era README, AGENTS e docs. Nenhum código, manifesto, lockfile, migration ou workflow foi encontrado. O comando Git retornou erro de repositório nas duas pastas. O histórico e as alterações pendentes ficam indeterminados. Ferramentas e limitações de ambiente em [TEST_RESULTS.md](TEST_RESULTS.md).

### Baseline aprovada

Plataforma interna de uma empresa para 20 usuários simultâneos, acessível futuramente pela internet com autenticação e complementar ao Proj. Stack Next.js, React, TypeScript estrito, Tailwind, shadcn/ui, Lucide, NestJS em monólito modular, API REST versionada com OpenAPI, PostgreSQL, Prisma, GitHub Actions e Playwright. Redis condicionado à necessidade. SMTP corporativo, convites, controle de acesso por projeto com negação padrão, arquivos privados e auditoria integram as entregas futuras. UUIDs internos e códigos do projeto com sequência segura em concorrência orientam a modelagem posterior.

No histórico, prevalecem o uso interno, o cadastro por convite, ciclo opcional, snapshot de execução e reteste como nova execução. Gestão de releases e ambientes, integração com Proj, IA e monitoramento completo ficam para o futuro conforme o escopo. MVP 1.0 cobre núcleo operacional com indicadores básicos, 1.1 cobre produtividade, 1.2 cobre indicadores completos, SLA e relatórios. A Etapa 01 se limita à fundação. Design System completo é a Etapa 02.

Metas de referência: P95 de consultas comuns até 500 ms; telas principais até 2 s; pesquisa e autosave até 1 s; disponibilidade mensal desejada de 99,5%. Continuidade: backup diário externo, retenção de backup de 30 dias, RPO de até 24 h, RTO de até 4 h e restauração mensal. Medições de desempenho e restauração requerem massa representativa e ambientes autorizados. A fundação prevê medição de duração HTTP nos logs técnicos e preparo dos testes futuros.

As divergências, o ajuste documental que requer aprovação e as pendências de infraestrutura estão em [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md). As especificações técnicas existentes são candidatas. Proposta de revisão desta etapa: schema sem entidades, OpenAPI restrito ao endpoint de saúde e política HTTP local. Alternativa: revisão documental ampla e separada dos contratos, permissões e schema funcional antes da fundação.

## GATE 01 — Arquitetura proposta

| Área | Decisão proposta |
|---|---|
| Monorepo | pnpm workspaces com lockfile único, scripts da raiz e tsconfig estrito comum. Next em apps/web e Nest em apps/api. Um pacote packages/contracts para o contrato técnico e tipos gerados. Adiar packages/ui, packages/config e diretórios vazios até haver reutilização efetiva. |
| Web | Next App Router com página técnica em português-BR, sem componentes de domínio. A consulta é renderizada no servidor em tempo de requisição, com timeout, sem cache e URL interna em variável server-only. Exibir sucesso ou indisponibilidade em texto acessível. Tailwind, entrada de configuração shadcn e um ícone Lucide caso ajude a comunicar estado. Preparar aliases e requisitos de tema para o Design System. |
| API | Nest com adaptador HTTP padrão Express e módulos limitados a configuração e saúde. Validação centralizada de configuração e entradas futuras, filtro global de erros, logs JSON com nível, rota, status e duração e cabeçalhos defensivos via Helmet. Bind local como padrão de desenvolvimento. |
| Contrato REST | Candidato `GET /api/v1/health` devolve HTTP 200 e `{"status":"ok"}` quando responde. Mede a disponibilidade HTTP do processo. O PostgreSQL é validado separadamente. Erros técnicos usam `{"code":"...","message":"..."}` em PT-BR e status HTTP correspondente, incluindo 404 e 500 genérico. Não expor stack, URL do banco, payload sensível ou estado interno. Swagger e JSON OpenAPI habilitados explicitamente em desenvolvimento e teste local. |
| Tipos | OpenAPI gerado pelo Nest como fonte do contrato. Gerar tipos consumidos pela web com openapi-typescript e conferir artefato em CI. Verificar em execução o status e o corpo esperados antes de mostrar a API como disponível. Alternativa avaliada: DTO manual partilhado, com maior risco de divergência em relação ao schema independente. |
| Ambiente | Variáveis propostas `API_HOST`, `API_PORT`, `API_BASE_URL`, `API_CORS_ORIGINS`, `API_OPENAPI_ENABLED` e `DATABASE_URL`. Validar tipos, protocolo e origens exatas. CORS desabilitado por padrão, permitindo somente origens exatas quando a lista estiver configurada, sem credenciais nesta etapa. Validar DATABASE_URL quando fornecida, obrigatória para testes de banco. Env exemplo contém valores ilustrativos locais e arquivos reais são ignorados. |
| PostgreSQL | Prisma 7 com datasource PostgreSQL, cliente gerado e adaptador pg. Schema físico inicial vazio de entidades, sem migration vazia. Validar schema e geração do cliente. Consulta estática `SELECT 1` com timeout e encerramento do pool em banco descartável autorizado. Documentar geração de migration local e aplicação controlada em CI quando existir uma migration versionada. Alternativa local: usar instância nativa autorizada quando Docker estiver indisponível. |
| CI | GitHub Actions com runner Linux, permissões de leitura e serviço PostgreSQL efêmero, após disponibilização de checkout oficial e autorização de uso remoto. O workflow local será preparado para install congelado, lint, formato, tipos, geração e validação do Prisma, testes, build e auditoria. Fixar referências de actions, navegador e imagem de serviço. Publicação depende de autorização própria. |

### Versões e dependências candidatas

| Área | Versões e finalidade |
|---|---|
| Runtime | Node.js 24 LTS (24.22.3 detectado), pnpm 11 (11.25.0 detectado) e TypeScript 5.9 estrito. Reutiliza as ferramentas disponíveis e simplifica a paridade entre Windows e CI. [Node](https://nodejs.org/en/about/previous-releases), [pnpm](https://pnpm.io/installation). |
| Web | Next.js 16, React e React DOM 19 da linha compatível com Next, Tailwind CSS 4 e `@tailwindcss/postcss` 4, shadcn CLI em versão estável para a configuração inicial e `lucide-react` estável se usado na página. [Next](https://nextjs.org/docs/app/guides/upgrading/version-16), [shadcn](https://ui.shadcn.com/docs/tailwind-v4). |
| API | NestJS 11 (`@nestjs/common`, core, platform-express e CLI), `@nestjs/swagger` 11, `reflect-metadata` 0.2, RxJS 7, Zod 4 para configuração central e Helmet 8 para cabeçalhos. Essa linha de Nest mantém a proposta TypeScript 5.9, enquanto o scaffold padrão do Nest 12 usa TypeScript 6. [Nest](https://docs.nestjs.com/faq/versions), [Swagger](https://github.com/nestjs/swagger/releases). |
| Banco | PostgreSQL 17.12 (linha madura e suportada), `prisma`, `@prisma/client` e `@prisma/adapter-pg` 7 com patch alinhado, `pg` 8. A v7 segue suportada e usa o fluxo de migrations documentado para essa linha. [PostgreSQL](https://www.postgresql.org/support/versioning/), [Prisma](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7). |
| Qualidade | `eslint` 9 e `eslint-config-next` 16, `typescript-eslint` 8, Prettier 3, Vitest 4, Playwright 1 com Chromium, `openapi-typescript` 7 e tipos de Node, React e pg compatíveis. Suítes de integração e E2E usam os servidores reais. [Vitest](https://v4.vitest.dev/guide/migration), [Playwright](https://playwright.dev/docs/ci). |

As linhas são candidatas. Antes da instalação, conferir patches estáveis, engines, peers, licenças e avisos no registro autorizado. Fixar versões no manifesto e no lockfile. Adicionar dependências de ferramentas somente quando usadas. Redis, SMTP e SDKs de nuvem pertencem a etapas futuras.

### Backlog e rastreabilidade

Status inicial de todas as tarefas: Planejada. Vínculo de requisito: necessidade técnica de fundação do prompt mestre §11 e respectivos CA-FUND da §19. Os critérios funcionais e RN oficiais mantêm seus vínculos originais. Resultados e evidências de implementação estão pendentes de aprovação e execução.

| ID | Trabalho e arquivos previstos | Responsável | Depende de | Aceite / evidência |
|---|---|---|---|---|
| TASK-FUND-01 | Workspace e scripts. Criar package.json, pnpm-workspace.yaml, pnpm-lock.yaml, .gitignore, .node-version, tsconfig.base.json, eslint.config.mjs, configuração Prettier e exemplos de ambiente por app. | Arquiteto e DevOps | GATE 01, origem Git para operações em Git | CA-FUND-001/004. TEST-FUND-06, árvore e README local. |
| TASK-FUND-02 | API Nest. Criar apps/api/package.json, tsconfig, configuração Nest, src/main.ts, app.module.ts, configuração, filtro/validação/logging e health. | Backend e segurança | 01 | CA-FUND-003/007/008/010/011/012. TEST-FUND-01/02/03, OpenAPI e respostas HTTP reais. |
| TASK-FUND-03 | Prisma. Criar apps/api/prisma.config.ts, prisma/schema.prisma e código mínimo de conexão. Documentar o fluxo de migrações. | Banco e backend | 01, alvo isolado para a prova | CA-FUND-005/006. TEST-FUND-04, schema e SELECT 1. |
| TASK-FUND-04 | Frontend e contrato. Criar apps/web/package.json, tsconfig, Next/PostCSS, app/layout.tsx, page.tsx, globals.css, components.json e cliente server-only. Criar packages/contracts com schema e tipos gerados. | Frontend, UX e backend | 01, contrato de 02 | CA-FUND-002/009. TEST-FUND-03/05, build e relatório do navegador. |
| TASK-FUND-05 | Testes e CI. Criar suites unitária, HTTP, PostgreSQL e E2E, playwright.config.ts, configuração Vitest e .github/workflows/ci.yml. | QA e DevOps | 02/03/04 | CA-FUND-013/014/015/016/017. TEST-FUND-01 a 06. A execução remota depende do repositório e da autorização. |
| TASK-FUND-06 | Documentar execução local em README e guia aditivo, registrar versões, decisões, testes, critérios e bloqueios, revisar o diff e enviar ao GATE 04. | Documentação, revisão, requisitos e orquestração | 01 a 05, GATE 03 | CA-FUND-018 a 024 e checklist dos demais CA. TEST-FUND-07, relatório e aprovação. |

Em cada execução, o registro vinculará tarefa, arquivo, teste automatizado ou verificação manual, comando, resultado, evidência e aprovação. Pendências principais por tarefa: 01 origem do checkout, 03 PostgreSQL autorizado, 05 acessos de instalação e CI remoto. As demais tarefas aguardam principalmente a aprovação do plano.

### Estratégia de verificação

| Teste | Verificação |
|---|---|
| TEST-FUND-01 | Vitest, configuração válida, ausente e inválida, incluindo porta, URL e origens. Validar mensagens úteis e sanitizadas. |
| TEST-FUND-02 | Vitest, erros conhecidos e inesperados, corpo padronizado e ausência de segredos e stack na resposta. |
| TEST-FUND-03 | Integração HTTP com Nest real, API v1, OpenAPI documentando saúde, saúde 200, rota desconhecida 404, configuração de CORS e cabeçalhos. |
| TEST-FUND-04 | Integração Prisma/PostgreSQL real, validação e geração, SELECT 1, falha controlada e encerramento de recursos. Registrar CA-FUND-006 como bloqueado se o alvo autorizado estiver indisponível. Migração inexistente tem verificação de aplicação registrada como não aplicável. |
| TEST-FUND-05 | Playwright com Next e Nest reais, saúde confirmada pela web, feedback quando a API está indisponível e inspeção de foco, teclado e comunicação textual na página técnica. Guardar relatório/trace conforme resultado. |
| TEST-FUND-06 | Scripts propostos: pnpm install --frozen-lockfile, pnpm lint, pnpm format:check, pnpm typecheck, pnpm db:validate, pnpm test, pnpm test:integration, pnpm test:e2e, pnpm build e pnpm audit. Executar novamente os testes relacionados a cada correção. Registrar também a revisão de dependências e os builds individuais. |
| TEST-FUND-07 | Inspeção da árvore, baseline, registros persistentes, autorização, segredos, risco, diff, lacunas e correspondência dos 24 CA com evidências. Revisão defensiva e arquitetural. |

### Responsabilidades e ordem

No planejamento, o orquestrador consolidou a arquitetura e integrou duas revisões independentes de requisitos e QA. No GATE 02, reservar infraestrutura ao DevOps, contrato e código Nest ao backend, Prisma e scripts de banco ao especialista de dados, código Next ao frontend e validação da página ao especialista de UX. Segurança revisa bootstrap, logs e configuração. QA valida as aplicações e banco reais, o revisor avalia diff e regressões, documentação e requisitos atualizam evidências, e o orquestrador resolve dependências e controla o gate. Coordenar cada interface antes de editar arquivos partilhados.

Ordem proposta após aprovação: confirmar checkout e banco autorizado → workspace → API e Prisma em diretórios coordenados → frontend e contrato → testes e CI → revisão e correções no GATE 03 → aprovação humana no GATE 04. A matriz, o backlog, as decisões propostas e a sequência estão neste plano. Os registros oficiais seguem como referência. [Riscos](RISKS.md) e [aprovações](APPROVALS.md).
