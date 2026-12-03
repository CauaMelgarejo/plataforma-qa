# REP — Relatórios e homologação
Entrega: MVP 1.2.
## RN-REP-01 — Regras consolidadas
QA e líderes autorizados emitem; aprovação formal configurável por projeto; parecer aprovado, com ressalvas, reprovado ou inconclusivo; emissão imutável e revisão como nova emissão; filtros projeto/módulo/ciclo/equipe/período; PDF, Excel, CSV.
## Modelo lógico candidato
HomologationReport, ReportSnapshot, ReportApproval. Entidades propostas, não schema físico aprovado.
## Interface
Relatórios, emissão, revisão, aprovação. Aplicar padrões globais de UX e autorização.
## CA-REP-01 — Critérios de aceite
Alterar dados de origem não modifica relatório emitido; nova emissão preserva anterior; exportações respeitam acesso.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Responsável pela aprovação formal e layout final a definir.
