# TIME — Cronômetro
Entrega: MVP 1.0.
## RN-TIME-01 — Regras consolidadas
Um cronômetro ativo por QA, múltiplas execuções abertas; solicitar pausa anterior; ajustes manuais justificados; transferência preserva tempos por QA e histórico; cronômetro visível globalmente.
## Modelo lógico candidato
ExecutionTimeEntry, ExecutionHistory. Entidades propostas, não schema físico aprovado.
## Interface
Executor, cronômetro global, histórico. Aplicar padrões globais de UX e autorização.
## CA-TIME-01 — Critérios de aceite
Duas abas não iniciam dois cronômetros ativos; pausa exclui intervalo do tempo efetivo; transferência preserva autoria.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Política de inatividade e abandono de navegador a validar.
