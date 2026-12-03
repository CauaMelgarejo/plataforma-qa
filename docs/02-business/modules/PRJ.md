# PRJ — Projetos e módulos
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
