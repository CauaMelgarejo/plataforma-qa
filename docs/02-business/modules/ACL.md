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
