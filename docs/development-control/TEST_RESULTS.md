# Resultados da fundação

Data: 03/12/2026. Ambiente Windows, PowerShell 7.6.9, Node.js 24.22.3, pnpm 11.25.0, Vitest 4.1.12, Playwright 1.65.2 e PostgreSQL 17.12 descartável.

## Testes executados

| ID | Critérios | Comando | Resultado real e evidência |
|---|---|---|---|
| TEST-FUND-01/02 | 010–014 | `pnpm test` | 25 aprovados em 3 arquivos. Ambiente válido, inválido, ausente, erros internos, sanitização e validação central. Reteste após correção de glob de shell também passou. |
| TEST-FUND-03 | 003/007/008/010–012/014 | `pnpm test:integration` | 5 aprovados. Nest HTTP em loopback, 200, 404, CORS, cabeçalhos, Swagger local e fechado por padrão. O sandbox inicial retornou EACCES para loopback. O reteste autorizado fora dele passou. |
| TEST-FUND-04 | 005/006/013/014 | `pnpm test:postgres` | 2 aprovados. PostgreSQL 17.12 autenticado via SCRAM, banco `qa_platform_test`, credencial sem privilégios administrativos. Consulta real e falha controlada por credenciais inválidas. Servidor temporário encerrado. |
| TEST-FUND-05 | 002/003/009/013/014 | `pnpm test:e2e` | 2 aprovados com Playwright e Chromium v1255. Next e Nest reais, erro real de conexão recusada, PT-BR, status, foco, link de salto e origem interna ausente do HTML. |
| TEST-FUND-06 | 004/005/015–017 | `pnpm install --frozen-lockfile`, `pnpm peers check`, `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm db:validate`, `pnpm db:generate`, `pnpm contracts:check`, `pnpm build`, `pnpm audit` | Todos com saída 0 após correções. Quatro workspaces reconhecidos, tipos nos três pacotes e E2E, build Nest e Next com rota técnica dinâmica, OpenAPI sincronizado. Auditoria final informou zero vulnerabilidades conhecidas. |
| TEST-FUND-07 | 001/012/017–024 | Inventário, leitura de código, `Get-FileHash`, inspeção de exemplos e escopo | Quarenta e um originais preservados integralmente, e prefixo original de 750 bytes do README preservado. Somente os exemplos de ambiente constam da árvore. Sem SQL, sem implantação e sem publicação. Revisão de QA e validação cruzada dos 24 critérios. |

O smoke de `pnpm dev` recebeu HTTP 200 da API e da web, com o estado de API disponível na página. Os processos locais foram encerrados ao final.

Total da validação original por suíte: **34 aprovados, 0 reprovados e 0 ignorados**. Verificações estáticas e builds integram o gate sem acrescentar casos ao total.

## Falhas corrigidas e retestes

- Instalação inicial bloqueou builds de Prisma no pnpm. Adicionada allowlist de versões específicas de Prisma e engines; execução de Scarf desabilitada. Instalação congelada e geração Prisma aprovadas.
- ESLint 9 foi descontinuado. A tentativa inicial com ESLint 10 e o pacote de configuração padrão do Next revelou três peers incompatíveis. A troca pelos plugins diretos manteve o lint e removeu as incompatibilidades. `pnpm peers check` passou no lockfile final.
- A primeira auditoria mostrou um aviso alto em Effect ligado a Prisma e quatro moderados em glob/minimatch ligados ao Nest CLI. O Prisma passou a resolver Effect 3.22.1 no escopo de @prisma/config 7.10.1. O compilador padrão e tsc-watch substituíram o CLI para build e desenvolvimento. Auditoria, compilação, contrato, geração Prisma e testes passaram no lockfile revisado.
- O glob de exclusão do Vitest estava sem aspas. A revisão detectou possível expansão em Bash. A correção preserva o padrão completo. A suíte unitária continuou com os 25 testes esperados. A revisão também ajustou o banco de exemplo e incluiu arquivos .mjs no lint.
- O primeiro smoke de `pnpm dev` revelou que o Next 16.5 gerava um novo `AGENTS.md` automaticamente. A geração foi desabilitada para preservar a governança existente. Builds, dois testes Chromium e o segundo smoke de desenvolvimento passaram, com HTTP 200 e estado de saúde na web, sem gerar o arquivo.

## Verificações pendentes ou não aplicáveis

- Execução remota no GitHub Actions pendente de checkout oficial e autorização. O workflow está preparado e sua sintaxe YAML passou na verificação de formatação.
- Aplicação de migrations não aplicável. O schema Prisma tem datasource PostgreSQL e gerador, sem modelos ou arquivos SQL de migration.
- Carga, disponibilidade mensal, backup/restauração e homologação de segurança do produto ficam para os ambientes autorizados das etapas correspondentes.

## Remediação CA-FUND-010 — 03/12/2026

| Verificação | Evidência |
|---|---|
| Regra de regressão antes da correção | `pnpm --filter @qa/api exec vitest run src/api.integration.test.ts -t 'preserva a rejeição 415'` retornou saída 1. Esperado 415, recebido 500. O logger usou nível `error`. |
| Suíte unitária | `pnpm test` passou com 43, incluindo 18 casos novos. |
| Integração HTTP | `pnpm test:integration` passou com 9, incluindo 4 casos novos. O parser real devolveu 400, 413 e 415. O 415 foi registrado em nível `log`. O 500 inesperado manteve nível `error` e envelope sanitizado. |
| PostgreSQL e navegador | `pnpm test:postgres` e `pnpm test:e2e` passaram com 2 casos cada, utilizando PostgreSQL descartável e Chromium local. |
| Verificações complementares | Instalação congelada offline, peers, lint, formatação, tipagem, schema e geração Prisma, contrato OpenAPI e ambos os builds passaram. `pnpm dev` confirmou HTTP 200 da web e da saúde da API. |
| Auditoria online | Não executada nesta remediação, conforme a restrição de acesso remoto. O lockfile preserva o grafo da auditoria anterior. |

A reexecução totalizou **56 aprovados, 0 reprovados e 0 ignorados**. Foram adicionados 22 casos aos 34 existentes. [Evidência completa e revisão independente](FOUNDATION_REMEDIATION_REPORT.md).


## Aceite humano do GATE 04 — 03/12/2026

O responsável reconheceu os 56 testes aprovados do relatório de remediação e aprovou a Etapa 01 com ressalvas. Esse registro é uma decisão de aceite, sem nova execução de testes. A verificação offline de dependências não atualiza os avisos de vulnerabilidade. Uma nova consulta fica exigida antes da publicação oficial. Execução remota do GitHub Actions ainda pendente. [Aprovação formal](APPROVALS.md)

## Etapa 02 — Design System, 04/12/2026

- Pré-validação Playwright do protótipo local concluída nos dois temas e em seis resoluções, com sete capturas. [Evidências](DESIGN_SYSTEM_PROTOTYPE_VALIDATION.md)
- Código atual: 43 testes unitários da fundação e nove testes de unidade/renderização do Design System passaram. Lint, formatação, tipagem, validação e geração Prisma, OpenAPI, build de API, peers e auditoria npm também passaram.
- Build Turbopack, 13 regressões da fundação e execução dos 21 casos Playwright da etapa ficaram bloqueados pelo ambiente local. A compilação complementar com Webpack passou em uma etapa intermediária e compilou o código final, com `EPERM` na etapa final de prerender. Os testes originais foram preservados. [Relatório completo](DESIGN_SYSTEM_IMPLEMENTATION_REPORT.md)

### Reteste local autorizado — 04/12/2026

| Suíte | Resultado |
|---|---|
| Fundação | 43 unitários, 9 de integração HTTP, 2 com PostgreSQL 17.12 descartável e 2 E2E em Chromium. 56 de 56. |
| Design System | 9 unitários e 21 Playwright, com quatro comparações de referência visual. 30 de 30. |
| Verificações | Build padrão da API e do frontend com Turbopack, lint, formato, tipos e OpenAPI passaram. O servidor local com o build de produção respondeu HTTP 404 ao catálogo. |

Total de **86 aprovados, zero reprovados e zero ignorados** no reteste final. A inspeção da árvore de acessibilidade complementa axe e teclado. Os anúncios por leitor de tela permanecem pendentes. [Relatório, evidências e limitações](DESIGN_SYSTEM_IMPLEMENTATION_REPORT.md)

### Registro de validação assistiva — 04/12/2026

Nenhum cenário foi executado com leitor de tela. O roteiro manual registra os 20 cenários pendentes. A atualização documental preserva a contagem anterior e CA-DS-05 permanece parcialmente verificado. [Relatório de acessibilidade](DESIGN_SYSTEM_ACCESSIBILITY_REPORT.md)

### Aceite humano da Etapa 02 — 04/12/2026

O responsável reconheceu os 86 testes aprovados da última execução registrada, incluindo as 56 regressões da fundação, e aprovou a etapa com ressalvas. Este registro documenta a decisão humana. O CA-DS-05 permanece parcialmente verificado e exige a execução dos 20 cenários com leitor de tela real antes da homologação final do MVP 1.0. [Aprovações](APPROVALS.md)

## Etapa 03 — Revisão inicial, 04/12/2026

| Verificação preparatória | Resultado real |
|---|---|
| Prisma 7.10.1 em cópia temporária do modelo documental | Primeira validação do trecho isolado falhou sem datasource. Reteste com `generator` e `datasource` da fundação passou por `prisma validate --schema <rascunho>`. |
| Geração de DDL sem aplicação | `prisma migrate diff --from-empty --to-schema <rascunho> --script` passou. As 13 tabelas geradas correspondem às 13 tabelas nomeadas na proposta. |
| Compatibilidade local de Argon2id | Microteste Node 24.22.3 com entrada fictícia. Cinco derivações isoladas após aquecimento e 20 derivações em uma rajada concluídas. [Parâmetros, ambiente e limitações](AUTH_SECURITY_TECHNICAL_REVIEW.md#escolhas-técnicas-conciliadas-e-evidências) |

Sem aplicação de migration e sem execução de suítes da Etapa 03 ou regressões da baseline. Os 86 testes das etapas anteriores mantêm o resultado histórico. [Classificação do gate](AUTH_SECURITY_TECHNICAL_REVIEW.md#gate-inicial-da-implementação--04122026)

## Etapa 03 — Lote de dados

Em PostgreSQL 17.12 descartável, somente em 127.0.0.1, a migration `20261204000100_identity_security` aplicou com sucesso. A segunda execução retornou ausência de migrations pendentes. `vitest run src/database/identity-schema.integration.test.ts` aprovou 3 de 3 casos, incluindo seed, colisão concorrente de nomes de equipe, reutilização após arquivamento e rollback de transação. PostgreSQL encerrado no fim da prova. A auditoria das operações de administração efetiva é separada e depende da implementação.

Na primeira integração administrativa, a desativação falhou com o CHECK temporal do usuário. O adaptador Prisma/pg 7.10.1 tratou o sufixo de fuso de `timestamptz` como UTC sem converter as horas. A correção usa conexões Prisma em UTC e leitura de amostras críticas de relógio como epoch em milissegundos. A asserção que identificou a falha foi preservada.

## Etapa 03 — Consolidado final local

Série final de 115 aprovados, zero reprovados e zero ignorados, com 86 regressões anteriores e 29 testes novos. A correção de fuso e a guarda administrativa passaram no PostgreSQL 17.12. O Chromium passou 5 de 5 cenários novos, incluindo associação pelo BFF sem corpo e 20 contas simultâneas. A correlação da emissão e entrega foi confirmada no banco local. Os resultados intermediários foram preservados no [relatório](AUTH_SECURITY_TEST_REPORT.md).

## Etapa 03 — Auditoria complementar

122 testes aprovados, zero reprovados e zero ignorados nas rodadas finais locais. Foram reexecutados os 115 históricos e acrescentados cinco testes funcionais, um teste de acessibilidade em 24 combinações de tela e tema e um ensaio de performance isolado. A validação assistiva real permanece pendente. [Resultados e evidências](AUTH_SECURITY_COMPLEMENTARY_AUDIT_REPORT.md) · [Medições](AUTH_SECURITY_PERFORMANCE_REPORT.md)

## Etapa 04 — Provas locais do gate inicial

| Verificação | Comando ou cenário executado | Resultado |
|---|---|---|
| Schema documental temporário | `pnpm --filter @qa/api exec prisma validate --schema <temporário>` com o schema vigente, dez modelos documentais e relações inversas | Válido, 23 modelos. Nenhuma alteração em `apps/api/prisma/schema.prisma`. |
| SQL gerado para análise | `pnpm --filter @qa/api exec prisma migrate diff --from-empty --to-schema <temporário> --script` | 23 tabelas no DDL gerado. As FKs simples de pai e módulo precisam ser conciliadas com as compostas do candidato. SQL da Etapa 04 sem aplicação. |
| Fronteira, autorização e HTTP | `pnpm --filter @qa/api exec vitest run src/security/identity-boundary.test.ts src/administration/authorization.test.ts src/api.integration.test.ts` | **18 aprovados, zero reprovados e zero ignorados** no reteste com loopback autorizado. Na primeira execução, o sandbox negou conexão (EACCES em nove casos HTTP); a suíte passou sem alteração de código ou teste. |
| Administração e schema da identidade | `pnpm --filter @qa/api exec vitest run src/administration/administration.postgres.integration.test.ts src/database/identity-schema.integration.test.ts` após aplicar a migration vigente da Etapa 03 em PostgreSQL 17.12 descartável | **5 aprovados, zero reprovados e zero ignorados.** Inclui concorrência administrativa, guarda de última administração, integridade, rollback e catálogo. Cluster encerrado. |
| HTTP através do BFF real | Próprios serviços em portas 43320/43321 e PostgreSQL descartável, com `Invoke-WebRequest` e identidades fictícias. Condições do domínio verificadas por leitura autorizada posterior | **13 casos HTTP e três pós-condições confirmados.** Sem sessão em `GET /users` (401). Sem capacidade em listas de usuários, papéis, permissões e equipes (403). Alteração de papel e concessão sem autoridade (403). Escrita administrativa sem origem (403). Revisão de papéis e efeito anterior divergentes (409). Retirada do último ADM bloqueada (409). Revogação administrativa (204) seguida de sessão revogada (401). O perfil e as permissões do titular permaneceram intactos, e o último administrador manteve ADM. |

A primeira tentativa do ensaio HTTP extrassuíte não isolou o cabeçalho de origem entre operações. O PowerShell mantinha `Origin` dentro de `WebRequestSession.Headers`; por isso a chamada apresentada como “sem origem” recebeu 204. O reteste usou uma sessão de cliente com somente o cookie, em nova base descartável, e confirmou 403. A prévia do usuário ficou fora dessas rodadas.

A evidência atual se refere somente à Etapa 03 e à estrutura documental candidata da Etapa 04. Os 122 testes históricos continuam preservados, sem declaração de reexecução integral. Os casos complementares de L02/L07 fora do recorte descrito e as tarefas L05/L06 mantêm suas trilhas. [Matriz REST da Etapa 03](AUTH_SECURITY_COVERAGE_MATRIX.md) · [Gate da Etapa 04](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#gate-inicial--autorização-definitiva-condicionada)

## Etapa 04 — Reteste após aprovação complementar

| Prova | Comando ou método | Resultado |
|---|---|---|
| Prisma candidato completo | `pnpm --filter @qa/api exec prisma validate --schema <temporário>` com relações inversas e a nova entidade de consumo | 24 modelos válidos em cópia temporária, 13 vigentes e 11 candidatos. |
| DDL de revisão | `pnpm --filter @qa/api exec prisma migrate diff --from-empty --to-schema <temporário> --script` | 24 tabelas geradas, FKs de projeto/executor/destinatário e default MEDIA. DDL não aplicado. |
| Recuperação sintética | `node --input-type=module -` com chaves Ed25519 efêmeras e prova assinada em memória | Oito asserções aprovadas: prova válida, ausência de confiança, chave divergente, audiência divergente, executor divergente, expiração, alteração de destinatário e finalidade divergente. Sem prova transacional ou de consumo no banco. |

Preservadas as evidências anteriores de 23 testes, 13 verificações HTTP, três pós-condições e schema temporário anterior. A baseline de 122 permanece histórica. Migration, equivalência de constraints, drift, integração contextual e testes funcionais estão por executar no lote apropriado. [Reteste do gate](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#reteste-após-a-aprovação-complementar)

## Etapa 04 — RBAC, Projetos e Requisitos

Resultados e comandos da execução local estão no [relatório específico da Etapa 04](PROJECT_REQUIREMENTS_TEST_REPORT.md), com [performance](PROJECT_REQUIREMENTS_PERFORMANCE_REPORT.md) e [avaliação individual dos 28 critérios](PROJECT_REQUIREMENTS_ACCEPTANCE_MATRIX.md). Os resultados e ressalvas históricos continuam nos registros anteriores.

## Etapa 05.1 — CASE

| Verificação selecionada | Resultado local |
| --- | --- |
| Lint, formatação, tipagem e build | ESLint e Prettier no recorte alterado, tipagem da API, web e Playwright, build NestJS e Next.js com Webpack passaram. |
| Geração e validação do contrato | `pnpm contracts:generate` e `pnpm contracts:check` passaram. 15 operações CASE no documento gerado, com tipos atualizados e allowlist do BFF. |
| Regressão de autorização, consultas e OpenAPI | 15 casos Vitest aprovados em `project-authorization.test.ts`, `requirements-query.test.ts` e `requirements-openapi.test.ts`. |
| PostgreSQL | `tests/projects/run-local.ps1 -Schema` aplicou as três migrations em base descartável. Cinco casos aprovados, incluindo cobertura real em PostgreSQL. Prisma informou `No difference detected.` |
| Upgrade com dados anteriores | Aplicação do SQL de CASE em cópia sintética da Etapa 04 preservou o requisito de teste, preencheu sete classificações e cinco complexidades do projeto existente e comprovou a proteção da complexidade padrão. |
| Fluxos HTTP e regressão direta | Três novos fluxos CASE e seis casos de PRJ/REQ passaram na segunda execução. Casos cobrem perfis, união, 403/404, estado arquivado, concorrência, preservação de conteúdo, vínculo e cobertura. |
| Reteste de navegador | `tests/projects/run-local.ps1 -TestFilter case-browser.spec.ts` aprovou o caso CASE em Chromium. Validou edição, passos e teclado, troca de formato, histórico, vínculo, cobertura, reativação e configurações. Axe passou na tela avaliada a 390 px em claro e escuro. |

A primeira execução identificou conflito de contas sintéticas entre suítes e duas consultas ambíguas de elementos no teste de navegador. As contas foram separadas e as consultas passaram a usar o controle e a entrada visíveis. O reteste de acessibilidade local também corrigiu alvos isolados de CASE abaixo do tamanho verificado pelo axe. As asserções de comportamento e acessibilidade permanecem ativas.

A regressão histórica de PRJ/REQ que antes esperava N/D para requisito ativo passou a esperar 0% de cobertura real quando ele não tem cenário aprovado. Requisitos arquivados e cobertura validada seguem N/D nas condições documentadas. O caso e a evidência histórica da Etapa 04 foram preservados.

Validação seletiva Níveis 2 e 3. A baseline histórica de 148 permanece para o gate Nível 4. A execução do lote não aferiu novamente desempenho ou conformidade assistiva, e não encerra HOM-12, CA-DS-05 nem as demais pendências. [Parecer e escopo](STAGE_05_TEST_CASES_PLAN.md#entrega-local-do-lote-051)
