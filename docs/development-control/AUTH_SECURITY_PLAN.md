# Etapa 03 — Plano proposto de Autenticação e Segurança

**Data:** 04/12/2026  
**Estado:** análise e planejamento autorizados. Proposta submetida a aprovação específica antes da implementação.

## Escopo e diagnóstico

O módulo AUTH do MVP 1.0 prevê cadastro exclusivo por convite, login com e-mail e senha, recuperação via SMTP corporativo e desativação com revogação de acesso e preservação do histórico. A fundação já dispõe de NestJS com configuração validada, tratamento de erros, logs técnicos e contrato OpenAPI de saúde. O banco ainda está sem entidades de domínio. A interface proposta reutiliza os componentes da Etapa 02 em `apps/web`, com identidade verde-petróleo, claro/escuro e tipografia `system-ui`. [AUTH](../02-business/modules/AUTH.md) · [Escopo MVP](../01-product/SCOPE.md) · [Relatório da fundação](FOUNDATION_REPORT.md)

Propõe-se entregar AUTH e os controles necessários para proteger suas operações. A sequência oficial agrupa identidade, ACL e auditoria. Nesta proposta, a matriz completa por projeto, equipes, a consulta geral de auditoria, 2FA e os demais módulos ficam fora do recorte. O plano inclui a autorização administrativa mínima e o registro dos eventos de identidade que a aprovação específica delimitar. [Permissões](../02-business/PERMISSIONS.md) · [ACL](../02-business/modules/ACL.md) · [Auditoria](../02-business/modules/AUD.md) · [Sequência oficial](../06-development/DEVELOPMENT_PLAN.md)

## Arquitetura candidata

| Área | Proposta para aprovação |
|---|---|
| Identidade e sessões | Separar o módulo de identidade no Nest e reutilizar o prefixo REST e o envelope de erro da fundação. Avaliar sessão opaca com revogação no servidor e cookie HttpOnly. Definir a fronteira de origem entre Next e Nest, a política de cookies para cada ambiente e a proteção CSRF antes de fechar o contrato. |
| Persistência | Revisar o modelo lógico de usuários, convites, sessões e tokens de recuperação. Prever uso único e transacional de convites e tokens, revogação de sessões e preservação de histórico na desativação. Submeter o schema físico, as restrições e a primeira migration funcional à revisão antes da aplicação. |
| Senhas e recuperação | Avaliar Argon2id conforme a proposta oficial. Modelar recuperação com retorno que preserve a privacidade da conta. Validar o fluxo em ambiente autorizado com transporte local controlado. Credenciais do SMTP corporativo e verificação real de entrega seguem como dependências explícitas da homologação. |
| Administração e auditoria | Aplicar a regra aprovada de gestão de usuários e permissões pelo perfil ADM e negar por padrão no backend. Propor autorização explícita para emitir ou revogar convites e definir o primeiro ADM. Registrar eventos relevantes sem senha, token ou identificador de sessão nos logs. |
| Contratos e frontend | Detalhar sessões, convites, recuperação e usuários na especificação antes de gerar contratos e tipos. Propor telas de login, aceite de convite, recuperação e gestão de usuários. Usar os estados, rótulos e padrões de foco da Etapa 02. |

[Segurança e continuidade](../04-architecture/SECURITY_STORAGE.md) · [Modelo de dados](../04-architecture/DATABASE.md) · [Contratos REST](../04-architecture/API_CONTRACTS.md)

## Decisões ainda sujeitas a aprovação

| Tema | Decisão necessária |
|---|---|
| Escopo administrativo | Confirmar quem emite, reenvia e revoga convites, quais ações de gestão de usuários entram nesta etapa e como criar o primeiro ADM sem credenciais padrão. |
| Identificação | Definir normalização e unicidade do e-mail, política sobre domínios admitidos, comportamento de duplicidade e eventual reativação. |
| Sessão e senha | Aprovar política de senha, necessidade de rotação, expiração e renovação de sessão, efeito do reset sobre sessões existentes e política dos limites de requisição. |
| Convites e recuperação | Aprovar validade, reenvio e revogação, tratamento de falhas do transporte e limite de notificações. |
| Contrato e arquitetura | Aprovar desenho de origem e CSRF, endpoints, respostas, autorização por operação, modelo físico e recorte de eventos auditáveis. Retenção e procedimento LGPD continuam sujeitos às decisões aplicáveis. |

## Sequência de trabalho após aprovação

| Ordem | Entrega | Validação proposta |
|---|---|---|
| 1 | Detalhar regras, contratos e autorização. Revisar schema e migration. | Rastreio RN-AUTH-01 e CA-AUTH-01 por operação, revisão de arquitetura e dependências. |
| 2 | Implementar convites, credenciais, sessões e recuperação no backend. | Unidade e integração com PostgreSQL descartável para estados inválidos, expiração, transações e consumo único concorrente. |
| 3 | Proteger as operações administrativas e registrar os eventos de identidade autorizados. | Integração HTTP para acesso permitido e negado, desativação, perda de sessão e sanitização de erros e logs. |
| 4 | Implementar os fluxos web e integrar os contratos tipados. | E2E com Next, Nest e Chromium para convite, login, encerramento de sessão, recuperação e operação administrativa autorizada. Validar foco e feedback nos dois temas. |
| 5 | Executar gates e registrar o parecer técnico. | Lint, formatação, tipagem, builds, Prisma, OpenAPI, dependências e regressões da fundação e do Design System. Evidência por cenário vinculada ao aceite. |

O **CA-AUTH-01** exige evidência de cadastro com convite válido, recusa de convite usado ou expirado, perda de acesso após desativação e recuperação que preserve a privacidade da existência da conta. A suíte deve incluir a linha de base já registrada de 56 testes da fundação e 30 do Design System e os novos cenários aprovados. [Critério oficial](../02-business/modules/AUTH.md) · [Estratégia de testes](../05-quality/TEST_STRATEGY.md)

## Condições de seguimento

A execução futura depende de aprovação específica do planejamento. PEN-001 a PEN-005 permanecem abertas, assim como a execução remota do GitHub Actions e a nova consulta de vulnerabilidades antes de publicação oficial. Os 20 cenários do CA-DS-05 com leitor de tela real são uma condição da homologação final do MVP 1.0. A documentação da presente proposta não constitui implementação, execução de testes ou autorização de publicação. [Aprovações](APPROVALS.md) · [Pendências oficiais](../06-development/DECISIONS.md) · [Roteiro assistivo](DESIGN_SYSTEM_ACCESSIBILITY_REPORT.md#roteiro-dos-20-cenários)
