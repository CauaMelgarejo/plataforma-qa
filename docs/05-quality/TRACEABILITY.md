# Matriz de rastreabilidade inicial
Cada linha vincula regra, aceite e entrega. Implementação e evidência de teste ainda inexistentes.
- RN-AUTH-01 → CA-AUTH-01 → MVP 1.0 → Identidade e convites → teste pendente.
- RN-ACL-01 → CA-ACL-01 → MVP 1.0 → Equipes e permissões → teste pendente.
- RN-PRJ-01 → CA-PRJ-01 → MVP 1.0 → Projetos e módulos → teste pendente.
- RN-REQ-01 → CA-REQ-01 → MVP 1.0 → Requisitos e rastreabilidade → teste pendente.
- RN-CASE-01 → CA-CASE-01 → MVP 1.0 → Cenários → teste pendente.
- RN-LIB-01 → CA-LIB-01 → MVP 1.0 → Biblioteca e suítes → teste pendente.
- RN-DATA-01 → CA-DATA-01 → MVP 1.0 → Massas de teste → teste pendente.
- RN-PLAN-01 → CA-PLAN-01 → MVP 1.0 → Planos e ciclos → teste pendente.
- RN-EXEC-01 → CA-EXEC-01 → MVP 1.0 → Execuções → teste pendente.
- RN-TIME-01 → CA-TIME-01 → MVP 1.0 → Cronômetro → teste pendente.
- RN-EVID-01 → CA-EVID-01 → MVP 1.0 → Evidências → teste pendente.
- RN-BUG-01 → CA-BUG-01 → MVP 1.0 → Bugs → teste pendente.
- RN-RET-01 → CA-RET-01 → MVP 1.0 → Retestes → teste pendente.
- RN-EXP-01 → CA-EXP-01 → MVP 1.1 → Sessões exploratórias → teste pendente.
- RN-IMP-01 → CA-IMP-01 → MVP 1.1 → Impedimentos → teste pendente.
- RN-BOARD-01 → CA-BOARD-01 → MVP 1.1 → Kanban → teste pendente.
- RN-WORK-01 → CA-WORK-01 → MVP 1.1 → Área de trabalho e notificações → teste pendente.
- RN-IMPORT-01 → CA-IMPORT-01 → MVP 1.1 → Importação e exportação → teste pendente.
- RN-MET-01 → CA-MET-01 → MVP 1.2 → Dashboards e indicadores → teste pendente.
- RN-SLA-01 → CA-SLA-01 → MVP 1.2 → Metas, SLA e calendário → teste pendente.
- RN-REP-01 → CA-REP-01 → MVP 1.2 → Relatórios e homologação → teste pendente.
- RN-AUD-01 → CA-AUD-01 → MVP 1.0 → Auditoria e administração → teste pendente.

## Fundação técnica — remediação do GATE 04

- TASK-FUND-02 → CA-FUND-010 → filtro HTTP e suítes unitária e HTTP → APROVADO após reteste. A regressão preserva HTTP 415 e a classificação de log.
- TASK-FUND-06 → CA-FUND-022 → SEM EVIDÊNCIA SUFICIENTE para atestar o histórico de publicação. A decisão de eventual aceite com ressalva cabe ao responsável.
- [Matriz atualizada dos 24 critérios e evidências](../development-control/FOUNDATION_REMEDIATION_REPORT.md).

## Etapa 04 — detalhamento documental de projetos e requisitos

- RN-PRJ-01 → CA-PRJ-01 → árvore, integridade e leitura histórica no recorte local. A validação de novas execuções após arquivamento inclui EXEC quando disponível.
- RN-REQ-01 → CA-REQ-01 → histórico, requisitos ativos no denominador e cobertura N/D nesta etapa. A comprovação bidirecional da associação depende de CASE.
- RN-ACL-01 → CA-ACL-01 → isolamento por projeto, vínculo vigente e precedência. Os casos de cenários, arquivos e exportações pertencem aos módulos consumidores.

RT-PRJ-24 aprovou os 25 critérios complementares para verificação. RT-PRJ-25 mantém a avaliação parcial dos critérios que dependem de consumidores futuros. [Decisões aprovadas](../development-control/PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Matriz de aceite da Etapa 04](../development-control/PROJECT_REQUIREMENTS_ACCEPTANCE_CRITERIA.md)
