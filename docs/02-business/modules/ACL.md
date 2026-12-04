# ACL — Equipes e permissões
Entrega: MVP 1.0.
## RN-ACL-01 — Regras consolidadas
Seis perfis; múltiplos perfis por usuário; permissões por projeto; restrição explícita prevalece; negar por padrão; líderes conforme autorização individual; QA edita cenários de outros QAs autorizados.
## Modelo lógico candidato
Role, Permission, UserRole, Team, TeamMember, ProjectMember, ProjectPermission. Entidades propostas, não schema físico aprovado.
## Interface
Equipes, membros, matriz de permissões. Aplicar padrões globais de UX e autorização.
## CA-ACL-01 — Critérios de aceite
Usuário sem autorização não consulta nem exporta dados ou arquivos; Dev isolado não cria/executa cenários; restrição explícita vence concessão.
## Testes
Validar fluxo positivo, dados inválidos, acesso negado, persistência e regressão; testar concorrência e histórico quando aplicável.
## Pendências e propostas
Escopo de papéis globais e exceções administrativas a detalhar.

## Recorte aprovado da Etapa 03 — 04/12/2026

Equipes, seis perfis, múltiplos perfis por usuário, concessões individuais, restrições explícitas e motor de autorização integram a etapa. Projetos reais pertencem à Etapa 04. A validação integral de CA-ACL-01 continua a exigir os casos de acesso por projeto e de operações funcionais. [Matriz da Etapa 03](../../development-control/AUTH_SECURITY_PERMISSION_MATRIX.md)

## Recorte aprovado da Etapa 04 — 04/12/2026

DEC-PRJ-06 a DEC-PRJ-13 exigem vínculo vigente inclusive para ADM, gestor inicial e preservação de gestor efetivo, permissões individuais contextuais, delegação expressa e equipe sem concessão automática. A proteção de último ADM permanece independente da guarda contextual. [Decisões oficiais](../../development-control/PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Matriz de autorização](../../development-control/PROJECT_REQUIREMENTS_PERMISSION_MATRIX.md)
