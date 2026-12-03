# BUG — Bugs
Entrega: MVP 1.0.
## RN-BUG-01 — Regras consolidadas
Bug independente ou vinculado a múltiplos cenários e execuções; título, descrição, projeto, módulo, reprodução, esperado/obtido, severidade, prioridade, responsável, evidências e histórico; origem, ambiente, natureza e causa raiz separados; causa raiz opcional; reincidência nova ocorrência vinculada ao anterior. Dev solicita cancelamento com justificativa; QA aceita ou rejeita.
## Modelo lógico candidato
Bug, BugHistory, BugExecution, BugTestCase, BugRelation, BugCancellationRequest, Comment. Entidades propostas, não schema físico aprovado.
## Interface
Lista, detalhe, triagem, criação no executor. Aplicar padrões globais de UX e autorização.
## CA-BUG-01 — Critérios de aceite
Bug sem execução é permitido; Dev não encerra cancelamento sozinho; rejeição preserva histórico; causa raiz ausente não bloqueia.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Responsável inicial, transições excepcionais e categorias finais a validar.
