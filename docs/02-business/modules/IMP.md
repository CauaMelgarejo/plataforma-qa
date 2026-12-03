# IMP — Impedimentos
Entrega: MVP 1.1.
## RN-IMP-01 — Regras consolidadas
Registrar motivos de bloqueio; relacionar registros afetados; medir horas perdidas sem duplicar intervalos simultâneos do mesmo QA; pausa SLA conforme política e justificativa.
## Modelo lógico candidato
Impediment, ImpedimentHistory, ImpedimentLink. Entidades propostas, não schema físico aprovado.
## Interface
Lista, cadastro, resolução. Aplicar padrões globais de UX e autorização.
## CA-IMP-01 — Critérios de aceite
Dois impedimentos sobrepostos não somam duas vezes; pausa SLA somente se política permite.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Categorias, responsáveis e regra de atribuição temporal a detalhar.
