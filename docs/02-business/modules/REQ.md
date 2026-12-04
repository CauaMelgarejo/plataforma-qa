# REQ — Requisitos e rastreabilidade

Na Etapa 04, a autorização de REQ usa o [RBAC vigente](../../development-control/PROJECT_REQUIREMENTS_PERMISSION_MATRIX.md#política-vigente--rbac-aprovado-em-04122026). O contrato de histórico e matriz consta no [inventário vigente de operações](../../development-control/PROJECT_REQUIREMENTS_COVERAGE_MATRIX.md). A medição de cobertura depende de CASE.

Entrega: MVP 1.0.
## RN-REQ-01 — Regras consolidadas
Cadastrar requisitos, regras e critérios de aceite; cenário pode vincular múltiplos requisitos; arquivar requisito vinculado preservando histórico.
## Modelo lógico candidato
Requirement, RequirementHistory, TestCaseRequirement. Entidades propostas, não schema físico aprovado.
## Interface
Requisitos, detalhes, matriz. Aplicar padrões globais de UX e autorização.
## CA-REQ-01 — Critérios de aceite
Vínculos aparecem nos dois sentidos; arquivamento preserva histórico e exclui requisito de denominador ativo.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Obrigatoriedade dos vínculos e critérios de validação de requisitos a detalhar.

## Consolidação da Etapa 04 — 04/12/2026

DEC-PRJ-22 a DEC-PRJ-30 aprovam requisitos diretamente no projeto ou em módulo, título e descrição, regras e critérios estruturados, prioridade, estados, histórico com valores anteriores e reativação auditada. O critério de aceite é opcional na criação. Cobertura permanece N/D até CASE, sem requisitos arquivados no denominador ativo. CA-REQ-01 conserva a exigência de associação em ambos os sentidos quando CASE existir. [Decisões oficiais](../../development-control/PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Critérios](../../development-control/PROJECT_REQUIREMENTS_ACCEPTANCE_CRITERIA.md)
