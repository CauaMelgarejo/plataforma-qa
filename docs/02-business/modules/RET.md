# RET — Retestes
Entrega: MVP 1.0.
## RN-RET-01 — Regras consolidadas
Ao marcar corrigido, gerar atividade automática para QA atualmente responsável pelo bug; QA valida correção; falha reabre; nova correção gera nova tentativa; preservar histórico.
## Modelo lógico candidato
RetestTask, BugHistory, TestExecution. Entidades propostas, não schema físico aprovado.
## Interface
Fila de retestes, detalhe do bug. Aplicar padrões globais de UX e autorização.
## CA-RET-01 — Critérios de aceite
Repetição do mesmo evento não duplica tarefa (proposta técnica); QA valida e resolve; Dev não valida.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Reteste de bug sem cenário: registro próprio de validação; campos e fallback sem QA a definir.
