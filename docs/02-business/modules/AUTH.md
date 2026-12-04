# AUTH — Identidade e convites
Entrega: MVP 1.0.
## RN-AUTH-01 — Regras consolidadas
Cadastro exclusivamente por convite; e-mail e senha, recuperação via SMTP corporativo; desativar usuário e preservar histórico; revogar acesso.
## Modelo lógico candidato
User, Invitation, Session. Entidades propostas, não schema físico aprovado.
## Interface
Login, aceitar convite, recuperar senha, usuários. Aplicar padrões globais de UX e autorização.
## CA-AUTH-01 — Critérios de aceite
Convite válido permite cadastro; convite usado ou expirado não permite; usuário desativado perde acesso; recuperação não revela existência da conta.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Validade dos tokens, regras de senha e prazos de sessão foram decididos na Etapa 03. Parâmetros de implementação e controles de segurança continuam em revisão técnica.

## Consolidação da Etapa 03 — 04/12/2026

As decisões do responsável fixam a política de senha, sessões, convites e recuperação desta etapa. CA-AUTH-01 permanece como critério oficial e é complementado por CA-SEC-01 a CA-SEC-24. As propostas físicas e de API seguem em revisão. [Decisões](../../development-control/AUTH_SECURITY_APPROVED_DECISIONS.md) · [Critérios](../../development-control/AUTH_SECURITY_ACCEPTANCE_CRITERIA.md)
