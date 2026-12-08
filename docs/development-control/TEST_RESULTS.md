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

## Refinamento UX/UI da Etapa 05.1

Em 08/12/2026, a inspeção em Chromium mostrou navegação espalhada em faixas horizontais, filtros em largura total e pouca separação entre os campos do editor. O refinamento reuniu a navegação no shell autenticado, reorganizou filtros, listas, histórico e matriz e agrupou o editor tradicional e BDD. O frontend reutiliza Header, Breadcrumb, Button, Link, Badge, FormField, ConfirmationDialog e os estados do Design System. A associação de requisitos continua disponível no detalhe após salvar o rascunho.

- **Evidências locais.** 18 capturas anteriores e 20 finais em `test-results/ux051`, de login, projetos, detalhes, membros, equipes, módulos, requisitos, cenários, editores, histórico, rastreabilidade, usuários, administração e conta. O conjunto inclui a matriz em claro e escuro no celular, a sidebar recolhida e o menu móvel.
- **Regressões.** Três testes seletivos no Chromium passaram em PostgreSQL descartável. Foram verificados sidebar e tema persistentes, menu móvel e retorno de foco, visibilidade por permissão, seleção de projeto, retorno à matriz com filtro preservado e o fluxo CASE de edição, vínculo, aprovação, arquivamento, reativação e configurações. O reteste confirmou o nome acessível do seletor após o achado do axe.
- **Distribuição e ferramentas.** Matriz sem rolagem horizontal da página em 1920 × 1080, 1440 × 900, 1366 × 768, 768 × 1024 e 390 × 844, nos dois temas. O axe verificou as telas cobertas pela suíte. ESLint, formatação, tipagem, build Webpack e diff passaram.
- **Limites.** As tabelas largas podem rolar em sua própria região em telas estreitas. A verificação de acessibilidade foi automatizada e seletiva, sem homologação assistiva ou em outros navegadores. A validação funcional e as ressalvas anteriores mantêm seus marcos.

O aceite visual do refinamento foi registrado após o ajuste da tabela de usuários. A Etapa 05.2 aguarda o novo planejamento da Central de Testes. [Encerramento](APPROVALS.md#aceite-visual-e-encerramento--08122026)

## Simplificação para dois perfis

Em 08/12/2026, oito testes seletivos de autorização passaram. Na rodada de regressão, Vitest executou 89 testes da API em 18 arquivos, incluindo HTTP e PostgreSQL descartável, e nove testes unitários do Design System, todos aprovados. A API compilou com tsc e o frontend compilou com Webpack. A tentativa padrão do Turbopack encontrou EACCES na conexão local dos trabalhadores de PostCSS.

Com a base sintética de demonstração em loopback, a migração foi ensaiada com conta ativa ambígua e rejeitou a transição com rollback. Após desativar as 19 contas autorizadas, a execução real mapeou dois QA e um Visualizador ativos, manteve as 19 inativas, preservou os dois projetos e registrou 22 eventos. O fluxo por convite criou e verificou uma conta QA explícita e uma Visualizador padrão via BFF. A demonstração foi reiniciada com novas chaves locais, exigindo novo login para as sessões anteriores.

O primeiro E2E de Fundação limpou o diretório padrão de resultados e removeu artefatos locais ignorados que estavam na mesma árvore, inclusive a primeira cópia e o arquivo de senhas. As duas contas novas foram recuperadas pelo fluxo local autorizado e validadas novamente. A execução de navegador foi retomada com diretórios separados, fora do repositório.

| Verificação da regressão local | Aprovados |
| --- | ---: |
| API, incluindo integração HTTP e PostgreSQL | 89 |
| Design System unitário | 9 |
| Fundação em navegador | 2 |
| Identidade, incluindo auditoria local e carga de 20 contas | 12 |
| Projetos, requisitos, cenários e sidebar | 11 |
| Design System em navegador, incluindo quatro comparações visuais | 21 |
| Total de testes distintos | 144 |

Os resultados finais usam Chrome 158.0.8127.108 instalado no Windows. A primeira execução apontou ausência do Chromium empacotado, uma expectativa legada de perfil ainda presente e respostas 429 acumuladas entre suítes. A expectativa foi atualizada para o contrato aprovado. Os retestes usaram bases distintas por grupo, preservando os limites de requisição. O reteste de sidebar confirmou que a troca da própria conta de QA para Visualizador atualiza a navegação na mesma sessão. Lint, formatação, tipagem, builds, OpenAPI e comparação entre PostgreSQL migrado e schema Prisma passaram. O build do frontend usou Webpack. Não houve teste com leitor de tela real nesta rodada. CA-DS-05 e as demais ressalvas históricas mantêm sua classificação.

### Conferência para o aceite — 08/12/2026

| Origem | Baseline | Incluídos nos 144 | Reconciliação |
| --- | ---: | ---: | --- |
| Fundação e Design System | 86 | 86 | Casos e expectativas preservados. |
| Autenticação e Segurança | 36 | 32 | As unidades de autorização administrativa passaram de seis para duas. A negação por padrão e a inelegibilidade de conta ausente ou inativa foram preservadas. ALLOW/DENY, delegação e composição de perfis saíram da política. A proteção administrativa foi substituída pela guarda do último QA em PostgreSQL. |
| Projetos e Requisitos | 26 | 20 | Dez casos de autorização por seis perfis, vínculo, união e ADM efetivo deram lugar a cinco casos de autorização global por perfil único. Os quatro testes de banco e seis fluxos HTTP/navegador foram mantidos, com expectativas de autorização e cobertura atualizadas onde a regra mudou. O teste de performance PRJ/REQ permanece no repositório e foi executado historicamente. Ficou fora dos 144. |
| CASE | — | 5 | Três fluxos HTTP, um teste em navegador e um teste de agregação de cobertura no PostgreSQL. Os 15 casos da rodada seletiva de autorização, consultas e contrato incluíam regressões anteriores. |
| Refinamento | — | 1 | Sidebar, tema, navegação móvel, retorno à lista e atualização de acesso na própria sessão. |
| Total de testes distintos | 148 | 144 | 148 + 5 CASE + 1 sidebar − 4 administração − 5 projetos − 1 performance PRJ/REQ. |

Os testes individuais de convite delegado e o fluxo de composição de permissões foram substituídos sem mudar a contagem. A negação uniforme no convite, a alteração de perfil na sessão existente e o convite com QA explícito passaram a ser verificados. O cenário automatizado de acessibilidade permanece e deixou de visitar a rota de catálogo administrativo removida. [Baseline](PROJECT_REQUIREMENTS_TEST_REPORT.md#contagem-reconciliada) · [Evidência de performance histórica](PROJECT_REQUIREMENTS_PERFORMANCE_REPORT.md)

No backend, os fluxos reais via BFF registraram HTTP 403 para Visualizador ao criar requisito, arquivar projeto, criar ou editar cenário, alterar configuração CASE, emitir convite ou tentar elevar o próprio perfil. Na integração do serviço com PostgreSQL, duas contas QA tentaram se rebaixar em paralelo. Uma alteração foi confirmada, a outra recebeu 409, e a tentativa de desativar a conta QA remanescente também recebeu 409. O banco manteve essa conta ativa. [Projetos e requisitos](../../tests/projects/projects.spec.ts) · [Arquivamento](../../tests/projects/project-recovery.spec.ts) · [CASE](../../tests/projects/cases.spec.ts) · [Perfil](../../tests/identity/complementary-audit.spec.ts) · [Convite](../../tests/identity/identity.spec.ts) · [Último QA](../../apps/api/src/administration/administration.postgres.integration.test.ts)

A revisão reutilizou os resultados de testes e compilação. Capturou seis telas da demonstração em Chrome a 1440 × 900, com dados fictícios, nos temas claro e escuro e com a sidebar recolhida e expandida. O Turbopack encontrou EACCES na comunicação local com o worker de PostCSS. O comando `pnpm --filter @qa/web build --webpack` concluiu a compilação de produção. O aceite permanece humano.

### Ajuste da tabela de usuários — 08/12/2026

A tabela de usuários recebeu larguras próprias para as sete colunas. A revisão da tela em Chrome a 1440 × 900 confirmou “Equipes”, “Visualizador” e “Desativado” em uma linha, com os botões da primeira conta em duas linhas, nos temas claro e escuro. A 390 px, a rolagem horizontal ficou dentro da região da tabela. Lint e formatação dos arquivos afetados passaram, e o build de produção com Webpack foi concluído. O erro local EACCES do Turbopack permanece registrado na tentativa anterior.

A rodada foi pontual e preserva a reconciliação de 144 testes. O desempenho de Projetos e Requisitos segue aberto em [HOM-12](OPERATIONAL_HOMOLOGATION_BACKLOG.md). Capturas locais `ux051-usuarios/usuarios-claro.png` e `ux051-usuarios/usuarios-escuro.png`. O responsável aprovou o ajuste visual em 08/12/2026. [Aceite](APPROVALS.md#aceite-visual-e-encerramento--08122026)

## Central de Testes — lote 05.2

| Verificação seletiva | Resultado final |
| --- | --- |
| PostgreSQL descartável | Seis testes aprovados em integridade e matriz. Aplicação limpa da migration `20261208000200_test_plans` e comparação com o schema Prisma sem divergências. |
| API e navegador | Quatro cenários distintos aprovados, sendo dois fluxos HTTP reais pelo BFF, um fluxo da Central no Chrome e uma regressão do editor CASE. Cobertura de 403, 404, 409, alterações concorrentes, unicidade por ciclo, hierarquia, histórico e retorno à biblioteca com filtro preservado. |
| Verificações estáticas e builds | Lint e formatação dirigidos, build NestJS, tipagem web, build Next.js com Webpack e conferência do OpenAPI aprovados. |

A primeira integração de banco tentou recriar um catálogo CASE já provisionado pela migration. A preparação de dados foi corrigida. O primeiro teste visual encontrou rolagem horizontal da página a 390 px. A grade foi ajustada e o reteste de navegador passou. As capturas locais em `central-052` cobrem Definir, Biblioteca, Visualizador no tema escuro e tela estreita. A baseline reconciliada de 144 permanece histórica. A rodada não reexecutou a suíte integral nem a homologação com tecnologia assistiva real.

**Parecer técnico:** favorável ao aceite de Definir. A verificação com execução real, os resultados e a retirada justificada de itens executados ficam para 05.3. PEN-004 e PEN-005 seguem abertas para o gate de uploads, assim como as demais pendências oficiais. [Rastreabilidade](REQUIREMENTS_TRACEABILITY.md#central-de-testes--lote-052)

## Reformulação global ELOOM — 08/12/2026

| Verificação de encerramento | Resultado final |
| --- | --- |
| Vitest | 90 casos de API, incluindo HTTP e PostgreSQL descartável, e nove casos unitários do Design System aprovados. |
| Playwright em Chrome 158 no Windows | Dois casos da Fundação, 12 de Identidade, 14 de Projetos, CASE e Central, e 21 do Design System aprovados. As quatro referências visuais ELOOM passaram em comparação normal, sem atualização de imagens durante a regressão. |
| Gates técnicos | ESLint, Prettier, tipagem, build da API, build web com Webpack, OpenAPI, validação Prisma e comparação das cinco migrations com o schema passaram. O build Webpack precisou de execução local autorizada após EPERM na pré-renderização no ambiente restrito. |
| Aplicação com dados fictícios | 64 combinações de 16 rotas autenticadas, dois temas e duas larguras (1440 e 390 px). As duas famílias tipográficas foram carregadas em todas as combinações, sem rolagem horizontal da página ou erros JavaScript observados. O editor BDD foi aberto e capturado nos dois temas. O axe de Identidade cobriu também as rotas públicas, nos dois temas. |

Total de **148 casos distintos aprovados** na rodada de encerramento após retestes dirigidos. A primeira execução de acessibilidade encontrou contraste transitório insuficiente nos botões secundários durante a troca de tema. O CSS passou a aplicar texto e fundo do tema juntos, e o teste de acessibilidade de Identidade passou no reteste. Seis casos de Projetos e Central inicialmente retornaram 429 por compartilharem a mesma base de teste. Os seis passaram em bases descartáveis separadas, com o limite da aplicação preservado. Os resultados históricos e as imagens anteriores do Design System permanecem disponíveis.

As capturas da aplicação foram registradas no artefato local `aplicacao-eloom`. CA-DS-05 permanece parcialmente verificado. A rodada não incluiu leitor de tela real, homologação operacional, o ensaio de desempenho PRJ/REQ pendente nem publicação. [Aceite do protótipo](APPROVALS.md#aceite-do-protótipo-eloom--08122026) · [Pendências](OPERATIONAL_HOMOLOGATION_BACKLOG.md)

## Layout das telas de projeto — 08/12/2026

Oito casos seletivos distintos aprovados em Chrome local com PostgreSQL descartável: cinco fluxos de API para permissões, árvore, rastreabilidade e recuperação, e três fluxos de navegador para acessibilidade, navegação do projeto e editor CASE. Dois testes de navegador ainda apontavam para a navegação anterior. Os seletores foram adaptados ao layout aprovado e os dois testes passaram no build final. O teste de navegação também verificou foco no título, retorno com filtro, submódulos, acesso e configurações conforme o perfil e cancelamento do arquivamento por Escape.

Lint, formatação dos arquivos afetados, tipagem web e build Webpack passaram. A verificação visual local cobriu as sete telas e Configurações. Módulos, Cenários e Rastreabilidade foram conferidos a 390 px no tema escuro, sem rolagem horizontal do documento. Na listagem de requisitos, a API existente fornece o identificador do módulo, então a coluna indica o vínculo. A matriz mostra o nome do módulo fornecido pelo seu contrato. O lote 05.3 permanece suspenso. [Aceite](APPROVALS.md#aceite-do-layout-de-projeto--08122026)

## Test Runner e Execução Manual — lote 05.3

### Entrega

O 05.2 já fornecia o ciclo inicial, as suítes estáticas e o item único por cenário e ciclo. Foram reutilizados os cenários CASE, os vínculos de requisitos, o projeto atual e os componentes ELOOM. Na Central, o QA seleciona o plano e a suíte, filtra a fila, inicia um cenário ou uma sequência, registra os passos e volta à fila no mesmo contexto. Também pode iniciar um cenário avulso aprovado. O Visualizador consulta a fila e o histórico. Resultados usa o último resultado válido por item distinto. A aba mostra planejados, aprovados, reprovados, bloqueados, pendentes, tentativas abertas e histórico com responsável e duração.

A migração `20261208000300_test_executions` acrescenta a tentativa com snapshot imutável, o resultado por passo, intervalos com autoria e eventos auditáveis. Índices parciais limitam cada QA a um cronômetro ativo e cada item planejado a uma tentativa aberta. A alteração do resultado final e o ajuste manual da duração exigem justificativa. Os intervalos originais são preservados. A inatividade tem referência inicial de 15 minutos, configurável ou desativável por tentativa. O tempo para no instante calculado pelo servidor e a próxima mutação registra a pausa, inclusive após fechar a aba.

| Operações REST em `/api/v1` | Finalidade |
| --- | --- |
| `GET /projects/{id}/test-executions/workspace` | Fila e indicadores por projeto, plano e suíte. |
| `GET /projects/{id}/test-executions` e `GET /projects/{id}/test-executions/{executionId}` | Histórico paginado de tentativas e detalhe com snapshot, passos e os 50 eventos mais recentes. A trilha completa permanece no banco. |
| `POST /projects/{id}/test-executions` e `PATCH /projects/{id}/test-executions/{executionId}` | Início idempotente e ações com revisão, inclusive salvamento, pausa, retomada, ajuste, transferência, cancelamento, conclusão e correção. |
| `GET /test-executions/active` | Indicador global do cronômetro do QA autenticado. |

### Verificações

| Verificação seletiva | Resultado |
| --- | --- |
| Vitest em `execution-rules.test.ts` | 4 aprovados. Precedência, justificativa, inatividade e cálculo de cobertura. |
| Playwright em `test-executions.spec.ts` | 2 aprovados. Fluxos HTTP/SQL e navegador reais, com PostgreSQL 17 descartável em loopback e dados sintéticos. |
| Playwright em `test-plans.spec.ts`, `case-browser.spec.ts` e `project-recovery.spec.ts` | 6 regressões aprovadas. Planejamento, biblioteca/CASE e recuperação de projetos. |
| Verificações estáticas | Lint e formatação dos arquivos afetados, tipagem do monorepo, contrato OpenAPI sincronizado, build NestJS e build Next.js com Webpack aprovados. |
| Chrome 158.0.8127.108 em Windows | Runner capturado nos temas claro e escuro em 1280 px. Sem rolagem horizontal do documento a 390 px. Axe no Runner sem violações detectadas nos dois temas com os filtros WCAG aplicados pelo teste. |

O lote teve 12 verificações automatizadas de teste aprovadas no recorte selecionado. A regressão completa fica para o gate de Nível 4. As capturas locais estão em `exec-053/runner-light.png` e `exec-053/runner-dark.png` na área de visualizações desta sessão. Um reteste inicial expirou por usar o rótulo do botão de abertura para confirmar o ajuste. Corrigido o localizador, o reteste aprovou a gravação e a trilha do ajuste. O driver `pg` emitiu um aviso de descontinuação relacionado a consulta concorrente no cliente, sem falha observada.

### Critérios e evidências

| Critério | Situação técnica no lote | Evidência |
| --- | --- | --- |
| CA-EXEC-01 | Verificado no recorte local | Alteração do cenário preservou o snapshot. Precedência, justificativas, observação de reprovação, correção com antes/depois, tentativas independentes, cancelamento e avulsa foram exercitados. Reteste vinculado a defeito pertence a 05.4. |
| CA-TIME-01 | Verificado no recorte local | Disputa por item e cronômetro, transferência, retomada, pausa, atualização da página e ajuste com autoria exercitados. Limite de inatividade e opção desativada verificados em teste unitário com relógio controlado. |
| CA-PLAN-01 | Integração verificada localmente | Fila distinta entre suítes, resultados reais no ciclo e encerramento com justificativa para itens pendentes. O aceite humano de 05.2 segue separado. |
| CA-ACL-01, CA-PRJ-01 e CA-REQ-01 | Evidência complementar local | Consulta pelo Visualizador, início e pausa negados para esse perfil, rejeição de ID fora do projeto, bloqueio de novas execuções em rascunhos e registros arquivados, consulta histórica após arquivamento e cobertura pela regra aprovada. Preservadas as classificações anteriores. |
| CA-MET-01 | Recorte parcial da Central | Indicadores do ciclo reconciliados com as tentativas. N/D verificado na unidade para denominador zero. O módulo gerencial MET permanece futuro. |
| CA-DS-05 | Parcialmente verificado | Verificação pontual do Runner nos dois temas. O roteiro obrigatório com leitor de tela real permanece na homologação. |

### Limites e pendências

O cálculo usa requisitos ativos do projeto e os cenários obrigatórios aprovados, planejados e vinculados no ciclo. As avulsas e canceladas ficam fora dos indicadores do ciclo. [Regra de cobertura](STAGE_05_TEST_CASES_PLAN.md#cobertura-validada-no-lote-053)

Continuam abertas as pendências de infraestrutura, segurança, acessibilidade e homologação, inclusive o desempenho em HOM-12. Os IDs de execução e passo já permitem vincular recursos futuros. Evidências, uploads, bugs e retestes vinculados pertencem a 05.4. PEN-004 e PEN-005 seguem como dependências do gate de uploads. Aguardando aceite humano de 05.3.

## Central de Testes — fluxo integrado

Definir, Executar e Resultados compartilham projeto, plano e árvore de suítes. A biblioteca e o editor CASE ficam na Central. O editor organiza os passos em tabela e agrupa os campos complementares. A navegação do projeto passou a apontar o trabalho de cenários para a Central pelo acesso global. As rotas históricas, vínculos, revisões e registros foram preservados.

A criação na suíte usa `POST /projects/{projectId}/test-plans/{planId}/suites/{suiteId}/cases`. Persiste cenário, passos, requisitos selecionados, aprovação quando solicitada, item planejado, associação e auditoria em uma transação. Reenvios da mesma intenção recuperam o cenário criado. A edição contextual pode salvar e aprovar em uma transação com as mesmas guardas do CASE. A lista do plano usa cenários distintos com associações ativas.

O relatório por suíte usa seus itens diretos e inclui as tentativas daquele item no ciclo, independentemente da suíte de origem da execução. Todas as suítes agrega os itens distintos do plano. A cobertura validada e o resultado válido seguem as fórmulas anteriores. A implementação reutiliza o modelo existente e o Runner, incluindo snapshot, autosave e cronômetro.

Passaram 12 testes seletivos com Playwright, HTTP e PostgreSQL 17 descartável. Foram cinco da Central, dois de execução, três de CASE, um do editor CASE no navegador e um de navegação. O teste integrado foi retestado isoladamente após corrigir localizadores de interface. Os quatro testes unitários de execução, o lint e a formatação direcionados, o OpenAPI e os builds NestJS e Next.js com Webpack também passaram. Foram conferidos os temas claro e escuro e a largura de 390 px.

As evidências exercitam rollback de aprovação inválida, reenvio concorrente, rejeição de suíte de outro projeto, bloqueio de escrita pelo Visualizador, atualização com aprovação, histórico e contagem única entre suítes. As capturas estão em `central-integrada-implementada/` na área de visualizações desta sessão. As migrations existentes foram aplicadas apenas às bases descartáveis de teste, sem nova migration. O fluxo integrado aguarda aceite humano. O lote 05.4 e as pendências de homologação seguem abertos.

Ajuste pontual em `app-shell.css`: o título mantém o foco programático ao navegar pela sidebar, agora sem contorno. O build Webpack passou. Na demonstração atualizada em `http://127.0.0.1:43962/projetos`, o navegador confirmou Projetos e Central de Testes sem contorno no título e com contorno visível nos links percorridos por teclado.
