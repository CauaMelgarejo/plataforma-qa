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
Validade de tokens, política de senha e sessão: proposta técnica a validar.
