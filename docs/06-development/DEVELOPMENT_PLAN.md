# Plano de desenvolvimento

Da Etapa 04 em diante, cada mudança usa [validação por impacto e risco](../05-quality/TEST_STRATEGY.md#níveis-de-validação). Use busca e documentação focadas, reaproveite decisões vigentes e registre evidências nos controles existentes. Encerramento de etapas, mudanças estruturais amplas e publicação seguem o Nível 4.

Gate inicial: aprovação da documentação, inspeção do repositório se existente, arquitetura e schema revisados, contratos e permissões detalhados. Sequência: fundação e CI; identidade/ACL/auditoria; projetos/requisitos; cenários/biblioteca/massas/planos/suítes; ciclos/execução/tempo; evidências/bugs/retestes; homologação 1.0; exploratórios/impedimentos/Kanban/notificações/busca/importação/preferências; homologação 1.1; calendário/SLA/metas/métricas/relatórios; homologação 1.2. Capturar eventos desde 1.0. Não implementar integrações futuras. Backlog por módulo abaixo, sem estimativas de prazo não fornecidas.
- AUTH | MVP 1.0 | Identidade e convites | aceite CA-AUTH-01
- ACL | MVP 1.0 | Equipes e permissões | aceite CA-ACL-01
- PRJ | MVP 1.0 | Projetos e módulos | aceite CA-PRJ-01
- REQ | MVP 1.0 | Requisitos e rastreabilidade | aceite CA-REQ-01
- CASE | MVP 1.0 | Cenários | aceite CA-CASE-01
- LIB | MVP 1.0 | Biblioteca e suítes | aceite CA-LIB-01
- DATA | MVP 1.0 | Massas de teste | aceite CA-DATA-01
- PLAN | MVP 1.0 | Planos e ciclos | aceite CA-PLAN-01
- EXEC | MVP 1.0 | Execuções | aceite CA-EXEC-01
- TIME | MVP 1.0 | Cronômetro | aceite CA-TIME-01
- EVID | MVP 1.0 | Evidências | aceite CA-EVID-01
- BUG | MVP 1.0 | Bugs | aceite CA-BUG-01
- RET | MVP 1.0 | Retestes | aceite CA-RET-01
- EXP | MVP 1.1 | Sessões exploratórias | aceite CA-EXP-01
- IMP | MVP 1.1 | Impedimentos | aceite CA-IMP-01
- BOARD | MVP 1.1 | Kanban | aceite CA-BOARD-01
- WORK | MVP 1.1 | Área de trabalho e notificações | aceite CA-WORK-01
- IMPORT | MVP 1.1 | Importação e exportação | aceite CA-IMPORT-01
- MET | MVP 1.2 | Dashboards e indicadores | aceite CA-MET-01
- SLA | MVP 1.2 | Metas, SLA e calendário | aceite CA-SLA-01
- REP | MVP 1.2 | Relatórios e homologação | aceite CA-REP-01
- AUD | MVP 1.0 | Auditoria e administração | aceite CA-AUD-01

## Recorte e gate da Etapa 03 — 04/12/2026

A Etapa 03 inclui AUTH, equipes e autorização administrativa, motor central e auditoria de identidade. Autorização por projeto é preparada na arquitetura e a gestão de projetos reais fica na Etapa 04. A consulta geral de auditoria permanece posterior. A execução depende de revisão de schema, contratos e políticas e autorização específica. Os 20 cenários com leitor de tela real do CA-DS-05 são obrigatórios antes da homologação final do MVP 1.0. [Plano consolidado](../development-control/AUTH_SECURITY_IMPLEMENTATION_PLAN.md)

## Recorte e gate da Etapa 04 — 04/12/2026

Projetos, módulos, requisitos, autorização contextual, histórico e matriz integram a Etapa 04. O relacionamento com cenários e a guarda de novas execuções terão validação nos módulos consumidores. O detalhamento documental define lotes condicionados à aprovação técnica e à autorização específica. [Plano técnico da Etapa 04](../development-control/PROJECT_REQUIREMENTS_IMPLEMENTATION_PLAN.md)

## Planejamento da Etapa 05 — 04/12/2026

A Etapa 04 recebeu aceite com ressalvas. O [núcleo CASE da Etapa 05.1](../development-control/STAGE_05_TEST_CASES_PLAN.md#entrega-local-do-lote-051) foi autorizado e entregue para aceite humano. Os lotes seguintes continuam sujeitos a autorização específica.

**Reorganização proposta em 08/12/2026.** Agrupar PLAN e LIB em organização manual, EXEC e TIME em execução integrada e EVID, BUG e RET no fluxo de defeitos e retestes. DATA entra em incremento do MVP 1.0 após decisão sobre a política de dados. A sequência anterior permanece como referência até aprovação da Central de Testes. [Roadmap candidato](../development-control/STAGE_05_TEST_CASES_PLAN.md#roadmap-proposto)
