# PLAN — Planos e ciclos
Entrega: MVP 1.0.
## RN-PLAN-01 — Regras consolidadas
Planos de testes; ciclos com nome, descrição, projeto, responsável, datas e status; associar cenários existentes sem duplicação; atribuir casos a QAs; encerramento com pendentes/bloqueados exige justificativa; critérios informativos; reabertura justificada e auditada.
## Modelo lógico candidato
TestPlan, TestCycle, TestCycleCase, TestAssignment. Entidades propostas, não schema físico aprovado.
## Interface
Planos, ciclos, distribuição, progresso. Aplicar padrões globais de UX e autorização.
## CA-PLAN-01 — Critérios de aceite
Cenário participa de vários ciclos; encerramento com pendências não é bloqueado após justificativa; reabertura mantém histórico.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Estados e inclusão de casos durante ciclo a detalhar.
