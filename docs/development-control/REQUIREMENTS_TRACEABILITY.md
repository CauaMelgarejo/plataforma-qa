# Rastreabilidade de aceite

## Etapa 01 — Fundação Técnica

Decisão humana de 03/12/2026. Etapa concluída e aprovada com ressalvas. A evidência técnica abaixo vem do [relatório de remediação](FOUNDATION_REMEDIATION_REPORT.md). A [aprovação formal](APPROVALS.md) registra a decisão humana.

| Critério | Aceite humano | Evidência registrada |
|---|---|---|
| CA-FUND-001 | APROVADO | Quatro workspaces, organização coerente e guia local. Instalação limpa concluída. |
| CA-FUND-002 | APROVADO | Next compilado, inicializado no E2E e confirmado no smoke de desenvolvimento. |
| CA-FUND-003 | APROVADO | Nest compilado, inicializado nos testes HTTP e confirmado no smoke. |
| CA-FUND-004 | APROVADO | TypeScript estrito e `pnpm typecheck` com saída 0. |
| CA-FUND-005 | APROVADO | Schema usa PostgreSQL e o Prisma 7 gerou o cliente. |
| CA-FUND-006 | APROVADO | Dois testes com PostgreSQL 17.12 descartável e conta sem privilégios administrativos. |
| CA-FUND-007 | APROVADO | API v1 e contrato OpenAPI reproduzível. JSON/UI testados em modo local explícito. |
| CA-FUND-008 | APROVADO | GET da saúde confirmado com HTTP 200 e corpo esperado. |
| CA-FUND-009 | APROVADO | Next consultou a API real e exibiu indisponibilidade quando a conexão foi recusada. |
| CA-FUND-010 | APROVADO | Regressão 500 → 415, envelope sanitizado, classificação do log e revisão independente favorável. O responsável aprovou o critério após o reteste. |
| CA-FUND-011 | APROVADO | Exemplos e guia para variáveis de ambiente, validação Zod e tratamento da origem no Next. Ressalva documental sobre Swagger em AUD-FUND-02. |
| CA-FUND-012 | APROVADO | Busca e revisão na árvore atual sem segredo real identificado. Atestação limitada à árvore observada. |
| CA-FUND-013 | APROVADO | Vitest, Playwright, configuração de integração e execução comprovados. |
| CA-FUND-014 | APROVADO | Testes reais de HTTP, PostgreSQL e navegador e testes unitários de regras técnicas. |
| CA-FUND-015 | APROVADO | Reteste local com 56 casos documentados no relatório de remediação. A consulta remota ao npm ficou fora desta correção. |
| CA-FUND-016 | APROVADO | Builds Nest e Next com saída 0 em cópia limpa. |
| CA-FUND-017 | APROVADO | Workflow preparado com comandos, banco efêmero e permissões restritas. O critério exige preparação. Execução remota segue pendente. |
| CA-FUND-018 | APROVADO | Hashes dos 41 originais idênticos à baseline e SHA-256 dos 750 bytes originais do README idêntico. |
| CA-FUND-019 | APROVADO | Status, aprovações, pendências, resultados e handoff disponíveis. A classificação atual consta deste relatório. |
| CA-FUND-020 | APROVADO | Árvore, OpenAPI e schema limitados à fundação. Apenas rota técnica de saúde e documentação quando autorizada. |
| CA-FUND-021 | APROVADO | PEN-001 a PEN-005 permanecem abertas em DECISIONS e OPEN_QUESTIONS. Operações observadas limitadas a testes descartáveis. |
| CA-FUND-022 | ACEITO COM RESSALVA | SEM EVIDÊNCIA HISTÓRICA SUFICIENTE. A árvore e os registros locais foram revisados. Checkout Git oficial e registros autorizados de publicação anterior continuam indisponíveis. |
| CA-FUND-023 | APROVADO | Revisão independente da correção, contrato intacto, hashes e evidência por critério. |
| CA-FUND-024 | APROVADO | Limites de Git/CI, migrations, segurança e ambiente registrados neste relatório e na governança. |

## Etapa 02 — Design System

O responsável aprovou a etapa com ressalvas em 04/12/2026. Reconheceu seis critérios verificados e os 86 testes aprovados na última execução registrada, dos quais 56 são regressões da fundação. O aceite humano da ressalva preserva CA-DS-05 como parcialmente verificado. A [matriz técnica](DESIGN_SYSTEM_ACCESSIBILITY_REPORT.md#matriz-dos-sete-critérios) e o [relatório de implementação](DESIGN_SYSTEM_IMPLEMENTATION_REPORT.md) preservam as evidências anteriores. O aceite funcional dos módulos segue na [matriz oficial](../05-quality/TRACEABILITY.md).

A regressão ELOOM de 08/12/2026 atualiza as evidências de navegador, contraste automatizado e referências visuais do catálogo. CA-DS-05 permanece parcialmente verificado e o roteiro assistivo continua obrigatório. [Resultados](TEST_RESULTS.md#reformulação-global-eloom--08122026)

| Origem | Componente ou entrega | Tarefa | Critério | Situação técnica e evidência |
|---|---|---|---|---|
| UX identidade, tema e tokens | Tokens, tema e densidade | TASK-DS-01 | CA-DS-01 | Verificado. Identidade, estados e temas. |
| UX controles, formulários e feedback | Primitivos P0 e estados | TASK-DS-02 | CA-DS-02 | Verificado. Unidade, interação e rótulos. |
| UX navegação e padrões de dados | Sidebar, abas, diálogo e tabela | TASK-DS-03 | CA-DS-03 | Verificado. Fluxo sintético navegável, teclado, foco e reflow. |
| Solicitação da Etapa 02 | Catálogo e guia | TASK-DS-04 | CA-DS-04 | Verificado. Demonstrações locais e HTTP 404 produtivo. |
| UX acessibilidade e qualidade | WCAG nas superfícies da etapa | TASK-DS-05 | CA-DS-05 | **Parcialmente verificado.** Ressalva aceita. Os 20 cenários com leitor de tela real são obrigatórios antes da homologação final do MVP 1.0. [Roteiro manual](DESIGN_SYSTEM_ACCESSIBILITY_REPORT.md#roteiro-dos-20-cenários) |
| Fundação e estratégia de qualidade | Regressões e gates de build | TASK-DS-05 | CA-DS-06 | Verificado. Comandos registrados e 56 testes da fundação preservados. |
| Escopo, UX e módulos futuros | P1 aprovados e contratos especializados | TASK-DS-06 | CA-DS-07 | Verificado. Oito P1 entregues. Os 21 itens adiados permanecem no backlog. |

[Plano](DESIGN_SYSTEM_PLAN.md) · [Inventário com rastreios de consumo futuro](DESIGN_SYSTEM_COMPONENT_INVENTORY.md)

## Etapa 03 — Autenticação e Segurança

| Origem | Escopo | Critérios e evidência prevista |
|---|---|---|
| RN-AUTH-01 | Identidade, convites, credenciais e sessões | CA-AUTH-01 e CA-SEC-01 a 10. Unidade, HTTP, PostgreSQL local e E2E. |
| RN-ACL-01 | Equipes, seis perfis, vínculos, permissões individuais, restrições e motor central | CA-SEC-11 a 15. O CA-ACL-01 preserva a validação futura do isolamento por projeto e dos recursos funcionais. |
| RN-AUD-01 | Eventos de identidade e administração | CA-SEC-16 e 17. O CA-AUD-01 preserva o escopo futuro do módulo de auditoria. |
| DEC-SEC-01 a DEC-SEC-30 | Integridade, segurança, interface, contrato e gate | CA-SEC-18 a 24 e vínculos específicos por critério. Linha de base preservada em 56 + 30 casos. |

[Matriz com pré-condições e evidências por critério](AUTH_SECURITY_ACCEPTANCE_CRITERIA.md) · [Plano de testes](AUTH_SECURITY_TEST_PLAN.md)

GATE-SEC-01 afeta RT-SEC-04 e CA-SEC-10/14/15/18. GATE-SEC-02 afeta RT-SEC-05/09/10 e CA-SEC-02/09/15/22. GATE-SEC-03 afeta DEC-SEC-11, RT-SEC-02 e CA-SEC-01/02/05/08. A revisão documental ainda não produz parecer funcional de aceite para nenhum critério da Etapa 03. [Gate inicial](AUTH_SECURITY_TECHNICAL_REVIEW.md#gate-inicial-da-implementação--04122026)

Os três bloqueios foram resolvidos documentalmente. CA-SEC-11/18 têm evidência inicial de seed, unicidade concorrente e rollback no lote de dados. CA-SEC-02/09/15/22 recebem a exigência de 202 sem projeção de dados. CA-SEC-05/08 exigem fonte offline íntegra para nova senha, com login independente. A homologação funcional depende das suítes dos lotes seguintes.

A série histórica da implementação verificou 13 critérios com parecer aprovado e 12 parcialmente verificados. A auditoria complementar atualiza a classificação para 19 aprovados no recorte local e seis parcialmente verificados, preservando o identificador CA-AUTH-01. A matriz de cobertura registra as evidências e lacunas das 40 operações REST. [Aceite](AUTH_SECURITY_ACCEPTANCE_MATRIX.md) · [Cobertura REST](AUTH_SECURITY_COVERAGE_MATRIX.md) · [Resultado histórico da implementação](AUTH_SECURITY_IMPLEMENTATION_REPORT.md)

O aceite humano da Etapa 03 em 04/12/2026 confirmou somente o recorte de desenvolvimento local. CA-SEC-01/05/09/19/20/21 seguem parcialmente verificados. A matriz técnica permanece a fonte de classificação. As verificações locais TASK-SEC-L01 a L07 e as pendências operacionais HOM-01 a HOM-14 registram seus critérios e condições de encerramento. [Aprovação](APPROVALS.md) · [Verificações locais](TASK_BOARD.md#verificações-locais-remanescentes-da-etapa-03) · [Homologação](OPERATIONAL_HOMOLOGATION_BACKLOG.md)

## Etapa 04 — projetos e requisitos em planejamento

| Requisito | Critério oficial | Evidência planejada |
|---|---|---|
| RN-PRJ-01 | CA-PRJ-01 | Hierarquia e profundidade, integridade por projeto, histórico e bloqueio de alterações após arquivamento. Prova de novas execuções depende de EXEC. |
| RN-REQ-01 | CA-REQ-01 | Rastreabilidade, arquivamento sem perda de histórico e denominador ativo. Evidência bidirecional com cenários depende de CASE. |
| RN-ACL-01 | CA-ACL-01 | Isolamento de projetos, vínculo e precedência de restrição. Provas de cenários, exportações e arquivos permanecem nos módulos consumidores. |

[Plano e critérios de verificação](PROJECTS_REQUIREMENTS_PLAN.md#aceite-testes-e-evidência-prevista)

### Consolidação da Etapa 04

| Trilha oficial | Decisões aplicáveis | Critérios complementares propostos | Evidência planejada |
|---|---|---|---|
| RN-PRJ-01 → CA-PRJ-01 | DEC-PRJ-01 a 06, 09, 13 a 21 e 29 | CA-PRJ-02 a 06 e 09 a 14 | Projeto, identificadores, vínculos, árvore, estados e provas concorrentes. Guarda de nova execução fica no consumidor EXEC. |
| RN-ACL-01 → CA-ACL-01 | DEC-PRJ-06 a 13 e 29 | CA-PRJ-04 a 08, 10, 14 e 15 | Matriz por capacidade, negações com vínculo e múltiplos perfis, evidência de isolamento. Cenários, arquivos e exportação ficam nos consumidores. |
| RN-REQ-01 → CA-REQ-01 | DEC-PRJ-22 a 30 | CA-REQ-02 a 08 | Requisitos, itens, histórico, matriz e denominador ativo. Vínculo real nos dois sentidos depende de CASE. |
| RN-AUD-01, arquitetura e Design System | DEC-PRJ-11 a 13, 28 a 30 e preservação da Etapa 03 | CA-PRJ-15 a 19 | Eventos, UI e acessibilidade, meta de consultas, regressões e escopo. Consulta geral continua em AUD. |

As 30 decisões estão mapeadas às sete questões do plano inicial. Os três critérios oficiais mantêm sua origem e o aceite local depende de execução futura efetiva. [Mapa das decisões](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Matriz completa e evidência por critério](PROJECT_REQUIREMENTS_ACCEPTANCE_CRITERIA.md) · [Casos de teste](PROJECT_REQUIREMENTS_TEST_PLAN.md)

RT-PRJ-01 a 05 → CA-PRJ-04/05/07/08/14 e CA-ACL-01. RT-PRJ-06 a 13 → CA-PRJ-05/09/10/11/15, CA-REQ-06 e CA-PRJ-01. RT-PRJ-14 a 20 → CA-PRJ-03/11/12/13/14 e CA-REQ-03/04/05. RT-PRJ-21 a 26 → CA-PRJ-07/08/16/17/18/19, CA-REQ-07/08 e salvaguarda dos critérios oficiais. CA-PRJ-10/15 e CA-ACL-01 vinculam a recuperação excepcional ao GATE-PRJ-01. Aprovação de critério requer comprovação futura. [Gate e dependências](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#gate-inicial--autorização-definitiva-condicionada)

### Rastreio do reteste de GATE-PRJ-01 a GATE-PRJ-04

| Deliberação | Entregas afetadas | Evidência planejada ou existente |
|---|---|---|
| GATE-PRJ-01 | CA-PRJ-05/08/09/10/14/15, CA-ACL-01 | API-X01 e registro de consumo. Oito verificações sintéticas de assinatura/contexto. Consumo e auditoria ainda não testados em runtime. |
| GATE-PRJ-02 | CA-PRJ-02/04/05/10/14 | API-P02/P06/P08 e API-M03. Testar associação inicial, transferência atômica e guardas conjuntas. |
| GATE-PRJ-03 | CA-PRJ-04/05/07/08/14 e CA-ACL-01 | Matriz atualizada. Falta origem autorizada das três concessões especiais. |
| GATE-PRJ-04 | CA-REQ-02/05 | Default MEDIA gerado em DDL temporário, com validação HTTP e histórico futuros. |

[Reteste](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#reteste-após-a-aprovação-complementar)

## Pilha vigente de evidências — Etapa 04 RBAC

| Requisito | Artefato de implementação | Validação |
| --- | --- | --- |
| RN-PRJ-01 | ProjectDomainService, ProjectController, árvore e telas de projeto | CA-PRJ-01 a CA-PRJ-19 na [matriz](PROJECT_REQUIREMENTS_ACCEPTANCE_MATRIX.md) |
| RN-REQ-01 | RequirementsService, itens, RequirementHistory e matriz | CA-REQ-01 a CA-REQ-08 na [matriz](PROJECT_REQUIREMENTS_ACCEPTANCE_MATRIX.md) |
| RN-ACL-01 | ProjectAuthorizationService, ProjectAclService, guards de vigência e BFF | CA-ACL-01 e CA-PRJ-04/05/06/07/08 na [matriz](PROJECT_REQUIREMENTS_ACCEPTANCE_MATRIX.md) |
| RN-AUD-01 | AuditLog e RequirementHistory | CA-PRJ-15, [auditoria independente](PROJECT_REQUIREMENTS_AUDIT_REPORT.md) |

Os 28 critérios preservam identificadores e os comportamentos atuais seguem as substituições aprovadas. A cadeia OpenAPI → métodos e endpoints está na [matriz de cobertura](PROJECT_REQUIREMENTS_COVERAGE_MATRIX.md). O histórico e as pendências das Etapas 01–03 permanecem.

O aceite humano da Etapa 04 preserva as 19 classificações técnicas parciais. Na proposta da Etapa 05, RN-CASE-01 e CA-CASE-01 orientam a criação e manutenção de cenários. CA-REQ-01 recebe evidência incremental apenas quando existirem vínculos reais bidirecionais. CA-ACL-01 recebe evidência incremental de isolamento no recorte CASE. A guarda de execução de CA-PRJ-01 e o snapshot e bloqueio de execução de CA-CASE-01 dependem de EXEC. [Plano](STAGE_05_TEST_CASES_PLAN.md)

| Critério | Rastreio da Etapa 05.1 | Dependência preservada |
| --- | --- | --- |
| RN-CASE-01 / CA-CASE-01 | Cadastro, edição, passos, formatos, estado, auditoria e recorte de RBAC em `cases.spec.ts` e `case-browser.spec.ts`. | Snapshot de execução e bloqueio de executar cenário arquivado em EXEC. |
| CA-REQ-01 | Integridade da junção, leitura bidirecional e cobertura real da base ativa em `cases.spec.ts`. | A situação parcial da Etapa 04 permanece registrada. A cobertura validada depende de EXEC. |
| CA-ACL-01 | Perfis, união, vínculo vigente, isolamento de projeto e 403/404 no recorte CASE. | Arquivos, exportações e execução em módulos futuros. |
| CA-PRJ-01 | Consulta histórica e bloqueio de mutação de CASE em projeto arquivado. | Bloqueio de iniciar execução em EXEC. |

[Resultados da Etapa 05.1](TEST_RESULTS.md#etapa-051--case)

## Rastreabilidade da política de dois perfis

As matrizes históricas mantêm a classificação registrada. A política de 08/12/2026 muda as expectativas de autorização abaixo. A simplificação e o refinamento foram encerrados com aprovação técnica e visual, preservando as ressalvas. [Aceite humano](APPROVALS.md#aceite-visual-e-encerramento--08122026)

| Critérios afetados | Expectativa vigente | Evidência da regressão local |
| --- | --- | --- |
| CA-SEC-09/10 e CA-SEC-12 a 15 | QA emite convites, perfil padrão Visualizador, escolha explícita de QA, perfil único e guarda do último QA | Alteração de perfil na mesma sessão, convites e teste concorrente no PostgreSQL |
| CA-ACL-01 e CA-PRJ-04/07/08 | Consulta global dos dois perfis, mutações por QA e vínculos organizacionais com integridade por projeto | Projetos, requisitos, recuperação administrativa e sidebar em Chromium |
| CA-CASE-01 | QA gerencia e aprova, Visualizador consulta, relações e IDs continuam vinculados ao projeto correto | CASE, cobertura e separação de recursos entre projetos |

[Regras vigentes](../02-business/PERMISSIONS.md) · [Resultados locais](TEST_RESULTS.md#simplificação-para-dois-perfis)

## Central de Testes — lote 05.2

| Critério | Evidência no recorte Definir |
| --- | --- |
| CA-LIB-01 | Lista CASE, filtros, seleção, reutilização entre planos e suítes e retorno ao contexto. A cópia independente entre projetos continua no backlog. |
| CA-PLAN-01 | Item único por cenário e ciclo; hierarquia de até dez níveis; bloqueio em Concluído; reabertura justificada e auditada; histórico de arquivo e retirada de vínculos. Itens já executados e encerramento com resultados reais dependem de EXEC. |
| CA-ACL-01, CA-PRJ-01 e CA-REQ-01 | Visualizador lê e recebe 403 ao tentar gravar. IDs e referências de outro projeto são rejeitados. Requisitos permanecem associados ao CASE, com cobertura validada em N/D. Preservadas as classificações históricas dos critérios. |
| CA-CASE-01 e CA-EXEC-01 | Editor e histórico CASE existentes continuam acessíveis. Snapshot, guardas e resultados de execução aguardam 05.3. |

[Plano e decisões aprovadas](STAGE_05_TEST_CASES_PLAN.md#autorização-do-lote-052--08122026) · [Resultados](TEST_RESULTS.md#central-de-testes--lote-052)

## Central de Testes — lote 05.3

A evidência local de CA-EXEC-01, CA-TIME-01 e das integrações com CA-PLAN-01, CA-ACL-01, CA-PRJ-01 e CA-REQ-01 consta na matriz de entrega. O recorte de indicadores da Central antecipa fórmulas aprovadas para execução sem encerrar CA-MET-01. As classificações históricas continuam vigentes. [Matriz técnica e resultados](TEST_RESULTS.md#test-runner-e-execução-manual--lote-053)

A adequação integrada acrescenta evidências para CA-CASE-01 e CA-PLAN-01 na criação e associação transacional. O relatório por suíte e plano reutiliza CA-EXEC-01 e as fórmulas vigentes, com cobertura validada calculada para o ciclo inteiro. [Resultados](TEST_RESULTS.md#central-de-testes--fluxo-integrado)
