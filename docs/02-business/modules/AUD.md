# AUD — Auditoria e administração
Entrega: MVP 1.0.
## RN-AUD-01 — Regras consolidadas
Logs de operações relevantes, acessíveis a administrador e líderes autorizados; preservar registros históricos por arquivamento; alterações de execução e tempo justificadas; não registrar segredos.
## Modelo lógico candidato
AuditLog, históricos específicos. Entidades propostas, não schema físico aprovado.
## Interface
Auditoria, configurações. Aplicar padrões globais de UX e autorização.
## CA-AUD-01 — Critérios de aceite
Log registra autor, data, antes/depois e justificativa quando aplicável; operações comuns não alteram logs.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Retenção de logs e procedimento LGPD a definir.

## Recorte aprovado da Etapa 03 — 04/12/2026

A etapa registra eventos de identidade e administração. A consulta geral e a política definitiva de retenção ficam para aprovação e entrega próprias. CA-AUD-01 permanece como critério do módulo. [Política de auditoria de identidade](../../development-control/AUTH_SECURITY_POLICIES.md#auditoria-de-identidade)
