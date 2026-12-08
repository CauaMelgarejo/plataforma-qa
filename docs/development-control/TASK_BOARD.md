# Quadro de tarefas

Atualização em 04/12/2026.

## Etapa 01 — Fundação Técnica

| Tarefa | Entrega | Situação |
|---|---|---|
| TASK-FUND-01 | Workspace, scripts e configuração compartilhada | Concluída |
| TASK-FUND-02 | API, saúde, OpenAPI e erros padronizados | Concluída. CA-FUND-010 aprovado após remediação. |
| TASK-FUND-03 | Prisma e validação de conexão PostgreSQL | Concluída |
| TASK-FUND-04 | Web técnica e contrato tipado | Concluída |
| TASK-FUND-05 | Testes e preparo do CI | Concluída. Execução remota do workflow pendente. |
| TASK-FUND-06 | Documentação, rastreabilidade, revisão e aceite | Concluída com a ressalva de CA-FUND-022. |

A Etapa 01 está concluída e aprovada com ressalvas. A nova consulta de vulnerabilidades antes da publicação oficial, a execução remota do GitHub Actions e PEN-001 a PEN-005 seguem registrados em [Decisões](DECISION_LOG.md).

## Etapa 02 — Design System

Etapa concluída e aprovada com ressalvas em 04/12/2026. Pré-validação visual e reteste integrado local concluídos.

| Tarefa | Entrega | Aceite | Situação |
|---|---|---|---|
| TASK-DS-01 | Identidade, tokens e temas | CA-DS-01 | Implementado. Temas e persistência verificados em Chromium. |
| TASK-DS-02 | Primitivos, formulários e feedback | CA-DS-02 | Implementado. Unidade e interações cobertas aprovadas. |
| TASK-DS-03 | Sidebar, abas, tabela e diálogo | CA-DS-03 | Implementado. Interações, foco e responsividade verificados. |
| TASK-DS-04 | Catálogo local e guia de uso | CA-DS-04 | Implementado. Acesso em desenvolvimento e HTTP 404 no build de produção verificados. |
| TASK-DS-06 | Oito P1 aprovados | CA-DS-07 | Implementado. Os outros 14 P1 e as sete estruturas especializadas permanecem no backlog. |
| TASK-DS-05 | Acessibilidade, verificações e regressões | CA-DS-05 e CA-DS-06 | Build e 86 testes passaram na rodada anterior. CA-DS-05 parcialmente verificado, com ressalva aceita. |

[Plano e responsabilidades](DESIGN_SYSTEM_PLAN.md) · [Inventário](DESIGN_SYSTEM_COMPONENT_INVENTORY.md)

[Acompanhamento por componente](DESIGN_SYSTEM_COMPONENT_STATUS.md) · [Quality gate](DESIGN_SYSTEM_IMPLEMENTATION_REPORT.md)

## Etapa 03 — Autenticação e Segurança

Implementação aceita pelo responsável com ressalvas no recorte de desenvolvimento local. Os três bloqueios históricos do gate foram resolvidos por aprovação complementar e reteste documental. As verificações locais listadas abaixo continuam abertas e autorizadas.

| Tarefa e lote | Requisito e decisão | Responsáveis | Status, arquivos e evidências | Critérios e próxima atividade |
|---|---|---|---|---|
| TASK-SEC-00 · Gate inicial | DEC-SEC-30; RT-SEC-01 a RT-SEC-10 | Orquestração, PostgreSQL/Prisma, segurança e QA/frontend; decisão do responsável pelo produto | Concluída. [Reteste satisfatório](AUTH_SECURITY_TECHNICAL_REVIEW.md#reteste-após-aprovação-complementar--04122026) | Gate documental fechado. |
| TASK-SEC-01 · Lote de dados | DEC-SEC-02/03/06/07/14/28; RT-SEC-03/04/09 | Orquestração e PostgreSQL/Prisma | Migration aplicada localmente e reexecução sem pendências. Três testes aprovados. [Resultados](TEST_RESULTS.md#etapa-03--lote-de-dados) | Evidência parcial de CA-SEC-11/12/18. Integrar os próximos lotes. |
| TASK-SEC-02 · credenciais e bootstrap | DEC-SEC-05/07/10 a 13; RT-SEC-02 | Backend e segurança | Entregue localmente. Fonte oficial ainda sem aquisição. Hash, corpus fictício e bootstrap concorrente testados. | CA-SEC-01/05, evidência e ressalva na matriz. |
| TASK-SEC-03 · sessão e fronteira | DEC-SEC-14 a 20; RT-SEC-01/06/07 | Backend, orquestração e segurança | Entregue localmente. Testes de limite temporal, revogação, CSRF e BFF. | CA-SEC-04/06/07/19/20, homologação HTTPS e proxy pendentes. |
| TASK-SEC-04 · convites e recuperação | DEC-SEC-04/08/21 a 26; GATE-SEC-02 | Backend e QA | Entregue localmente. Fluxos do Chromium e resposta delegada uniforme. | CA-AUTH-01 e CA-SEC-02/03/08/09, evidências e limites na matriz. |
| TASK-SEC-05 · administração e auditoria | DEC-SEC-01 a 06/09/20/27/28; GATE-SEC-01 | Backend e PostgreSQL | Entregue localmente. Seed, guarda, usuários, membros, equipes e privilégio SQL verificados. | CA-SEC-10 a 18, controles operacionais continuam pendentes. |
| TASK-SEC-06 · interfaces e contratos | RT-SEC-10; GATE-SEC-02 | Frontend, UX e contratos | Entregue localmente. 12 interfaces e 40 operações; contrato e tipos gerados. | CA-SEC-21/22, acessibilidade representativa. |
| TASK-SEC-07 · testes e auditoria | DEC-SEC-29/30 | QA, orquestração e auditor independente | Auditoria complementar concluída, 122 aprovados, com 115 históricos reexecutados. [Evidências](AUTH_SECURITY_COMPLEMENTARY_AUDIT_REPORT.md) | 19 critérios aprovados e seis parciais. Aceite humano local com ressalvas registrado. |
| TASK-SEC-08 · tema global | RT-SEC-10 | Frontend e QA | Entregue localmente. Persistência, ambos os temas e snapshots do catálogo verificados. | CA-SEC-21/23, validação assistiva de CA-SEC-21 ainda pendente. |

[Backlog, prioridades e dependências](AUTH_SECURITY_IMPLEMENTATION_PLAN.md#backlog-priorizado-e-ordem-de-implementação) · [Arquivos, evidências e parecer](AUTH_SECURITY_IMPLEMENTATION_REPORT.md)

## Verificações locais remanescentes da Etapa 03

Prioridades e responsáveis por função para acompanhamento. Todas as verificações abaixo estão **abertas e autorizadas no recorte local**. Registrar resultados reais e preservar o histórico. Se houver defeito impeditivo, suspender as atividades dependentes, corrigir no escopo autorizado e registrar os retestes. As atividades de topologia real e serviços externos ficam no backlog de homologação.

| ID | Prioridade | Verificação local | Critério | Responsável | Evidência para concluir |
|---|---|---|---|---|---|
| TASK-SEC-L01 | P1 | Bootstrap administrativo em terminal interativo | CA-SEC-01 | Identidade e QA | Execução em terminal com dados fictícios, ausência de eco da senha, saída, cancelamento e efeitos no PostgreSQL descartável |
| TASK-SEC-L02 | P1 | Cobertura HTTP negativa de operações sensíveis | CA-SEC-13 a 15, CA-SEC-19, CA-SEC-22 | Backend e QA | Casos vinculados à linha REST, status, envelope, efeitos no banco e autorização esperada |
| TASK-SEC-L03 | P1 | Limites de reenvio de convites | CA-SEC-03/20 | Identidade e QA | Limite, janela, retomada e comportamento HTTP com captura local |
| TASK-SEC-L04 | P1 | Privacidade do diagnóstico de convites delegados | CA-SEC-09/15/22 | Segurança e QA | Comparação de corpo, cabeçalhos e efeitos para emissão/reenvio conforme permissão e estados fictícios |
| TASK-SEC-L05 | P1 | Mudança autenticada de senha e eventos correspondentes | CA-SEC-05/07/16/17 | Identidade e QA | Alteração, rotação/revogação conforme contrato e evento sem dados sensíveis |
| TASK-SEC-L06 | P2 | Taxonomia dos eventos de auditoria | CA-SEC-16/17 | Segurança e QA | Mapeamento de ação, ator, resultado, correlação e metadados mínimos por família |
| TASK-SEC-L07 | P1 | Integridade e concorrência identificadas na matriz REST | CA-SEC-14/15/18 | Backend, PostgreSQL e QA | Efeitos de escritas concorrentes, versões esperadas, conflitos, consistência persistida e ausência de duplicação |

[Matriz REST](AUTH_SECURITY_COVERAGE_MATRIX.md) · [Critérios e lacunas](AUTH_SECURITY_ACCEPTANCE_MATRIX.md)

## Etapa 04 — Projetos e Requisitos

As 56 decisões e a autorização condicionada foram registradas. As verificações locais da Etapa 03 têm trilha específica no registro de testes.

| Tarefa e lote | Requisito/decisão | Responsáveis | Situação e arquivos/evidências | Critérios, bloqueio e próxima atividade |
|---|---|---|---|---|
| TASK-PRJ-00 · Gate inicial | RN-PRJ-01, RN-REQ-01, RN-ACL-01, RT-PRJ-01 a 26 e GATE-PRJ-01 a 04 | Orquestração, requisitos/autorização, dados e QA | Reteste registrado para 21 itens. Prisma em cópia temporária com 24 modelos e oito provas sintéticas de Ed25519. [Reteste](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#reteste-após-a-aprovação-complementar) | Bloqueado somente na origem das concessões expressas de GATE-PRJ-03. Próxima atividade: registrar a decisão e reavaliar o provisionamento e a fronteira. |
| TASK-PRJ-01 · Dados e pré-condições | RN-PRJ-01, RN-REQ-01, RT-PRJ-14 a 20, RT-PRJ-26 e GATE-PRJ-01 a 04 | Dados, backend e QA | Lote não iniciado. Modelo, entidade de consumo e DDL de revisão documentados. Verificações da Etapa 03 preservadas. | CA-PRJ-03/11/14, CA-REQ-05 e compatibilidade Etapa 03. Aguardar TASK-PRJ-00 e comprovar migration, equivalência e drift em PostgreSQL descartável. |
| TASK-PRJ-02/04, TASK-REQ-01, TASK-PRJ-03/05 | RN-PRJ-01, RN-REQ-01, RN-ACL-01 | Backend, frontend, QA e revisão independente | Lotes não iniciados. [Sequência e critérios](PROJECT_REQUIREMENTS_IMPLEMENTATION_PLAN.md#backlog-priorizado-e-ordem-de-implementação) | Aguardar gates e dependências aplicáveis. |

## Homologação final do MVP 1.0

| Atividade | Origem | Situação |
|---|---|---|
| Executar os 20 cenários com leitor de tela real e registrar ambiente, anúncios, resultados e evidências | Ressalva do CA-DS-05 aceita em 04/12/2026 | Pendente e obrigatória antes da homologação final. [Roteiro manual](DESIGN_SYSTEM_ACCESSIBILITY_REPORT.md#roteiro-dos-20-cenários) |

[Backlog operacional centralizado](OPERATIONAL_HOMOLOGATION_BACKLOG.md)

## Revisão de escopo da autorização — Etapa 04

Os lotes funcionais foram suspensos no estado parcial existente. A revisão atual autoriza somente análise e documentação. Não encerrar TASK-PRJ-00 ou TASK-PRJ-01 com base nas alterações parciais. A continuidade exige aprovação do modelo simplificado e revisão da matriz, dos critérios e da estratégia de migração. [Proposta RBAC](PERMISSIONS_SIMPLIFICATION_PROPOSAL.md)

## Etapa 04 — Encerramento técnico local

- [x] Consolidar a política aprovada, classificar o rascunho e reavaliar o gate.
- [x] Implementar RBAC, PRJ/REQ, auditoria, contratos e interfaces.
- [x] Consolidar [regressões, testes e limites](PROJECT_REQUIREMENTS_TEST_REPORT.md) e [revisão independente](PROJECT_REQUIREMENTS_AUDIT_REPORT.md).
- [x] Registrar o [aceite humano com ressalvas](APPROVALS.md#aceite-humano-da-etapa-04--04122026), preservando [verificações parciais e dependências](PROJECT_REQUIREMENTS_ACCEPTANCE_MATRIX.md).
- [ ] Homologar as pendências operacionais já registradas antes dos marcos correspondentes.

## Etapa 05 — Análise e planejamento

- [x] Inspecionar as fronteiras de CASE, PRJ/REQ, ACL e módulos consumidores e apresentar [plano inicial](STAGE_05_TEST_CASES_PLAN.md).
- [x] Aprovar e autorizar especificamente a fatia 05.1 de CASE. [Aceite do escopo](APPROVALS.md#autorização-da-etapa-051--case--04122026)
- [x] Implementar os dados, RBAC, operações REST, histórico, rastreabilidade e interface da fatia. [Consolidação](STAGE_05_TEST_CASES_PLAN.md#consolidação-autorizada--etapa-051)
- [ ] Registrar o aceite humano do lote CASE.
- [x] Refinar a interface e registrar capturas comparáveis do lote 05.1.
- [x] Registrar a substituição da política e inspecionar, em leitura, a base sintética.
- [x] Desativar as 19 contas autorizadas, migrar a demonstração e verificar convite com os dois perfis. [Transição](DECISION_LOG.md#transição-local-para-dois-perfis--08122026)
- [x] Registrar a aprovação técnica da simplificação para QA e Visualizador. [Aprovação](APPROVALS.md#aprovação-técnica-da-simplificação--08122026)
- [x] Ajustar a distribuição da tabela de usuários e conferir os dois temas. [Verificação pontual](TEST_RESULTS.md#ajuste-da-tabela-de-usuários--08122026)
- [x] Registrar o aceite visual da administração de usuários e encerrar a simplificação e o refinamento com as ressalvas preservadas. [Encerramento](APPROVALS.md#aceite-visual-e-encerramento--08122026)
- [x] Consolidar o planejamento da Central de Testes integrada. [Proposta](STAGE_05_TEST_CASES_PLAN.md#central-de-testes-integrada--proposta)
- [x] Registrar a autorização e as decisões do lote 05.2. [Autorização](STAGE_05_TEST_CASES_PLAN.md#autorização-do-lote-052--08122026)
- [x] Implementar e validar a Central de Testes no recorte 05.2. [Resultados](TEST_RESULTS.md#central-de-testes--lote-052)
- [ ] Registrar o aceite humano do lote 05.2.
- [x] Inspecionar a interface atual e apresentar a direção visual em protótipo separado.
- [x] Adaptar e verificar o protótipo com a linguagem visual ELOOM.
- [x] Registrar a aprovação visual do protótipo ELOOM.
- [x] Consolidar o Design System, aplicar o padrão às telas existentes e executar a regressão de encerramento. [Resultados](TEST_RESULTS.md#reformulação-global-eloom--08122026)
- [x] Aplicar o layout aprovado às sete telas de projeto e disponibilizar a aplicação local para validação. [Aceite](APPROVALS.md#aceite-do-layout-de-projeto--08122026)
- [x] Registrar o aceite visual do layout aplicado e da remoção do contorno dos títulos na navegação pela sidebar. [Aceite](APPROVALS.md#aceite-do-layout-de-projeto--08122026)
- [x] Registrar a autorização de implementação do lote 05.3 e a regra dos cenários obrigatórios. [Autorização](APPROVALS.md#autorização-do-lote-053--08122026)
- [x] Entregar e verificar o Runner, o histórico e os indicadores no ambiente local. [Entrega](TEST_RESULTS.md#test-runner-e-execução-manual--lote-053)
- [ ] Registrar o aceite humano do lote 05.3.
- [x] Validar o protótipo integrado e registrar a aprovação do fluxo. [Aprovação](APPROVALS.md#aprovação-do-fluxo-integrado-da-central--08122026)
- [x] Integrar criação contextual, editor CASE, Runner e Resultados no recorte de 05.3. [Verificações](TEST_RESULTS.md#central-de-testes--fluxo-integrado)
- [ ] Registrar o aceite humano da implementação do fluxo integrado.
