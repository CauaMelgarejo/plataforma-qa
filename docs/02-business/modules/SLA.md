# SLA — Metas, SLA e calendário
Entrega: MVP 1.2.
## RN-SLA-01 — Regras consolidadas
Metas por projeto/criticidade, alertas internos; SLA atendimento/correção por severidade, início configurável, horas úteis ou corridas; calendário global com exceções por equipe/projeto; pesos 1,2,3,5,8 configuráveis; preservar cálculos históricos.
## Modelo lógico candidato
QualityGoal, SLAPolicy, BusinessCalendar, CalendarException, ComplexityLevel, QualityAlert. Entidades propostas, não schema físico aprovado.
## Interface
Configurações, alertas, SLA. Aplicar padrões globais de UX e autorização.
## CA-SLA-01 — Critérios de aceite
Mudança de política não altera histórico; impedimento justificado pausa conforme política; metas não bloqueiam ciclos.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Precedência calendário equipe/projeto, prazos reais e regras de pausa a definir.
