# BOARD — Kanban
Entrega: MVP 1.1.
## RN-BOARD-01 — Regras consolidadas
Quadros configuráveis para atividades e demandas; título, descrição, projeto, responsável, prioridade, status, criação, prazo; histórico de movimentação; registro manual de disponibilização ao QA até Proj.
## Modelo lógico candidato
Board, BoardColumn, TaskCard, TaskHistory. Entidades propostas, não schema físico aprovado.
## Interface
Quadros, cartão, configuração. Aplicar padrões globais de UX e autorização.
## CA-BOARD-01 — Critérios de aceite
Movimentação registra data, origem e destino; data de disponibilização alimenta tempo de espera.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Colunas, transições, checklists e múltiplos responsáveis a validar.
