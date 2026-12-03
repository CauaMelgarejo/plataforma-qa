# Quadro de tarefas

Atualização em 03/12/2026.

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

Análise e planejamento concluídos para revisão. Todas as linhas abaixo são propostas e aguardam aprovação específica antes da implementação.

| Tarefa proposta | Entrega | Aceite proposto | Dependência de execução |
|---|---|---|---|
| TASK-DS-01 | Identidade, tokens e temas | CA-DS-01 | P0, após decisão visual |
| TASK-DS-02 | Primitivos, formulários e feedback | CA-DS-02 | P0, após TASK-DS-01 |
| TASK-DS-03 | Sidebar, abas, tabela e diálogo | CA-DS-03 | P0 base, após TASK-DS-02 |
| TASK-DS-04 | Catálogo local e guia de uso | CA-DS-04 | P0, em paralelo aos primeiros componentes |
| TASK-DS-06 | Composições avançadas e contratos especializados | CA-DS-07 | P1 somente para itens aprovados. Estruturas futuras ficam documentais. |
| TASK-DS-05 | Acessibilidade, verificações e regressões | CA-DS-05 e CA-DS-06 | P0, transversal e com revisão final do recorte aprovado |

[Plano e responsabilidades](DESIGN_SYSTEM_PLAN.md) · [Inventário](DESIGN_SYSTEM_COMPONENT_INVENTORY.md)
