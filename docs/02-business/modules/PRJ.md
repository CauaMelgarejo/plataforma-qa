# PRJ — Projetos e módulos

A Etapa 04 usa o [RBAC aprovado](../../development-control/PROJECT_REQUIREMENTS_PERMISSION_MATRIX.md#política-vigente--rbac-aprovado-em-04122026) e o [modelo físico vigente](../../development-control/PROJECT_REQUIREMENTS_DATA_MODEL.md#modelo-físico-vigente--rbac). O responsável principal de projeto ativo permanece ativo e vinculado. ADM efetivo pode recuperar projeto arquivado com justificativa, preservando o arquivo. Reativação é uma operação separada. As descrições anteriores de autoridade especial e gestor efetivo composto permanecem como histórico.

Entrega: MVP 1.0.
## RN-PRJ-01 — Regras consolidadas
QA pode atuar em vários projetos; projeto pode ter vários QAs; hierarquia flexível, limite inicial configurável 10 níveis; administrador e líder autorizado arquivam; arquivado somente consulta histórica.
## Modelo lógico candidato
Project, ProjectModule, ProjectMember. Entidades propostas, não schema físico aprovado.
## Interface
Projetos, detalhes, árvore, membros. Aplicar padrões globais de UX e autorização.
## CA-PRJ-01 — Critérios de aceite
Impedir ciclos na árvore e nível acima do limite; projeto arquivado não aceita novas execuções ou alterações.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Comportamento ao reduzir limite ou arquivar com trabalho ativo a validar.

## Consolidação da Etapa 04 — 04/12/2026

DEC-PRJ-01 a DEC-PRJ-21 e DEC-PRJ-29 detalham campos, membros, gestor, relações de equipe, hierarquia, unicidade e reativação autorizada. A redução abaixo da profundidade existente foi vedada. A contagem de arquivados nesse cálculo e a política para trabalho futuro ativo ainda exigem decisão. [Decisões oficiais](../../development-control/PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Hierarquia](../../development-control/PROJECT_REQUIREMENTS_HIERARCHY_RULES.md) · [Ciclo de vida](../../development-control/PROJECT_REQUIREMENTS_LIFECYCLE.md)
