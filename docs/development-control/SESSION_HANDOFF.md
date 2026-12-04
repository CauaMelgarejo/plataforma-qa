# Continuidade da sessão

A [diretriz de testes seletivos](../05-quality/TEST_STRATEGY.md#níveis-de-validação) vale desde a Etapa 04. A Etapa 04 mantém o [aceite humano com ressalvas](APPROVALS.md#aceite-humano-da-etapa-04--04122026). O [lote 05.1 de CASE](STAGE_05_TEST_CASES_PLAN.md#entrega-local-do-lote-051) aguarda aceite humano. Acompanhar as dependências registradas e iniciar lotes posteriores somente sob autorização.

Em 03/12/2026, o responsável aprovou formalmente o GATE 04 com ressalvas. A Etapa 01 — Fundação Técnica está concluída. CA-FUND-010 foi aprovado com a correção e a reauditoria favorável. CA-FUND-022 foi aceito com ressalva, com evidência histórica ainda insuficiente. O aceite reconheceu os 56 testes aprovados da remediação.

- Relatórios históricos preservados integralmente. [Implementação](FOUNDATION_REPORT.md) · [Auditoria](FOUNDATION_AUDIT_REPORT.md) · [Remediação](FOUNDATION_REMEDIATION_REPORT.md)
- Condições de seguimento: nova consulta de vulnerabilidades antes da publicação oficial, execução remota do GitHub Actions pendente e PEN-001 a PEN-005 abertas.
- Etapa 02 autorizada para análise e planejamento. O plano propõe tokens, componentes, catálogo interno e critérios de teste. [Plano da Etapa 02](DESIGN_SYSTEM_PLAN.md)
- Próxima atividade permitida: revisar a proposta, resolver as decisões de design indicadas e registrar a aprovação específica antes de implementar. Mudanças na fundação requerem necessidade técnica identificada e autorização correspondente.
- Na retomada, conferir os arquivos e o estado real do Git. Consultar [estado](PROJECT_STATUS.md), [aprovações](APPROVALS.md), [decisões](DECISION_LOG.md) e [rastreabilidade](REQUIREMENTS_TRACEABILITY.md).

## Detalhamento entregue da Etapa 02

O planejamento detalhou duas candidatas de identidade, 54 entradas de inventário, avaliação do catálogo, arquitetura, testes e sete critérios propostos. [Plano](DESIGN_SYSTEM_PLAN.md) · [Inventário](DESIGN_SYSTEM_COMPONENT_INVENTORY.md)

## Implementação da Etapa 02 — 04/12/2026

A alternativa A e o recorte de 33 componentes foram autorizados. O protótipo foi exercitado em loopback antes da implementação. Com a autorização posterior para Chromium e PostgreSQL descartável, o build padrão e 86 testes passaram, incluindo as quatro comparações visuais.

[Escopo](DESIGN_SYSTEM_AUTHORIZED_SCOPE.md) · [Relatório e pendências](DESIGN_SYSTEM_IMPLEMENTATION_REPORT.md)

## Validação final de acessibilidade — 04/12/2026

O Narrador foi desligado pelo responsável. Os 20 cenários com leitor de tela ficam no roteiro manual e estão pendentes de execução. CA-DS-05 permanece parcialmente verificado. [Relatório de acessibilidade](DESIGN_SYSTEM_ACCESSIBILITY_REPORT.md)

## Aceite humano e próxima etapa — 04/12/2026

A Etapa 02 foi concluída e aprovada com ressalvas. A decisão reconheceu seis critérios verificados e 86 testes da última execução, dos quais 56 são da fundação. O aceite do CA-DS-05 mantém o critério parcialmente verificado e obriga a execução dos 20 cenários assistivos antes da homologação final do MVP 1.0. Os 21 componentes adiados permanecem no backlog. PEN-001 a PEN-005 e a ressalva histórica do CA-FUND-022 continuam registradas. [Aprovações](APPROVALS.md)

A autorização definitiva e os três complementos fecharam a TASK-SEC-00 e a DEC-SEC-30. A implementação e os retestes locais terminaram com 115 aprovados e encaminharam o aceite ao responsável. Para a aquisição integral do corpus, obter autorização específica e destino com capacidade comprovada. [Relatório](AUTH_SECURITY_IMPLEMENTATION_REPORT.md) · [Gate e reteste](AUTH_SECURITY_TECHNICAL_REVIEW.md#reteste-após-aprovação-complementar--04122026)

## Auditoria complementar da Etapa 03 — 04/12/2026

122 testes aprovados nas rodadas finais, com os 115 históricos preservados. A matriz registrou 19 critérios aprovados e seis parciais e subsidiou a decisão de aceite local. Permanecem pendentes os ensaios assistivos, a fonte aprovada de senhas comprometidas, as provas de homologação operacional e PEN-001 a PEN-005. [Auditoria](AUTH_SECURITY_COMPLEMENTARY_AUDIT_REPORT.md) · [Matriz](AUTH_SECURITY_ACCEPTANCE_MATRIX.md)

## Aceite humano da Etapa 03 e retomada da Etapa 04 — 04/12/2026

A Etapa 03 foi aprovada com ressalvas controladas para desenvolvimento local. A matriz técnica preserva 19 aprovados e seis parciais, e os relatórios mantêm os 122 testes registrados. Continuam autorizadas as verificações TASK-SEC-L01 a L07. Se houver achado impeditivo, interromper as tarefas que dependem dele, corrigir no escopo aprovado e retestar. HOM-01 a HOM-14 permanecem abertas, assim como PEN-001 a PEN-005. Mantêm-se CA-FUND-022 e CA-DS-05 com suas ressalvas. [Aceite](APPROVALS.md) · [Verificações locais](TASK_BOARD.md#verificações-locais-remanescentes-da-etapa-03) · [Homologação](OPERATIONAL_HOMOLOGATION_BACKLOG.md)

O planejamento de Projetos e Requisitos foi registrado e aguarda decisão humana. A próxima ação autorizada para a Etapa 04 é a revisão documental. A implementação, as migrations e a mudança do contrato executável dependem de aprovação específica. [Plano](PROJECTS_REQUIREMENTS_PLAN.md)

## Consolidação da Etapa 04 — 04/12/2026

As 30 decisões de produto foram aprovadas e documentadas. O plano definitivo para revisão, incluindo 3 critérios oficiais e 25 propostos, aguarda deliberação dos grupos G04-01 a G04-04 e autorização expressa de implementação. Consulte as condições de cada lote antes de qualquer alteração executável. Pendências da Etapa 03 permanecem abertas no próprio quadro e no backlog de homologação. [Plano de implementação](PROJECT_REQUIREMENTS_IMPLEMENTATION_PLAN.md) · [Parecer e deliberações](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md)

### Autorização condicionada e estado do gate

As 56 decisões, a matriz complementar e os 25 critérios novos foram registrados. A revisão inicial bloqueou a implementação até resolver GATE-PRJ-01 a 04. A recuperação excepcional precisa de autorização específica executável e não consta das 49 rotas propostas. Na retomada, validar o estado do repositório, confrontar a deliberação com os quatro itens, atualizar o contrato, reavaliar as verificações locais pertinentes da Etapa 03 e retestar o gate antes de iniciar os lotes. As pendências externas conservam seu estado. [Gate](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#gate-inicial--autorização-definitiva-condicionada) · [Resultados](TEST_RESULTS.md)

### Reteste após aprovação complementar

GATE-PRJ-01 a GATE-PRJ-04 aprovados e consolidados. Pendente somente a fonte de concessões expressas de GATE-PRJ-03. Não implementar poderes especiais por herança de perfil, gestão ou atribuição do criador. Após decisão, revalidar catálogo, operação de restrições e provisionamento, registrar o resultado real de TASK-PRJ-00, e só então iniciar e comprovar TASK-PRJ-01. O parecer anterior, os 23 testes, 13 verificações HTTP, três pós-condições e os 122 testes históricos permanecem preservados. [Reteste](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#reteste-após-a-aprovação-complementar) · [Decisão pendente](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#ponto-único-para-deliberação)

### Pausa para revisar o modelo de permissões

O trabalho no modelo anterior foi interrompido com código parcial no schema, migration candidata, serviços/controlador, BFF e componentes web. Preservar esses arquivos e verificar o estado real e a aplicação de migrations em ambiente autorizado na retomada. O próximo ato é a decisão humana sobre RBAC, seguida de conciliação de decisões e gate revisado. [Proposta RBAC](PERMISSIONS_SIMPLIFICATION_PROPOSAL.md)

## Estado da entrega RBAC — 04/12/2026

A Etapa 04 foi aprovada com ressalvas no recorte local. A política vigente e os vínculos de evidência estão no [relatório de implementação](PROJECT_REQUIREMENTS_IMPLEMENTATION_REPORT.md). O rascunho de migration/autoridade foi preservado. A base de demonstração anterior ficou fora das execuções e não recebeu migration. Acompanhar os 19 critérios parciais e os marcos de CASE, EXEC, acessibilidade e homologação. Manter PEN-001 a PEN-005, HOM-01 a HOM-14, CA-FUND-022 e CA-DS-05 nas situações anteriores.
