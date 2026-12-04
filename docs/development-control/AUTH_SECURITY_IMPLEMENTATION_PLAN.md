# Etapa 03 — Plano técnico consolidado de Autenticação e Segurança

**Data:** 04/12/2026  
**Estado:** implementação autorizada após o reteste satisfatório da DEC-SEC-30. [Gate e reteste](AUTH_SECURITY_TECHNICAL_REVIEW.md#reteste-após-aprovação-complementar--04122026)

## O que mudou no plano inicial

O recorte inicial de AUTH e administração mínima foi ampliado pelas DEC-SEC-01 a 04 e DEC-SEC-27. A entrega inclui equipes, os seis perfis, múltiplos vínculos por usuário, concessões e restrições individuais e motor central de autorização. A consulta geral de auditoria permanece em etapa posterior. Foram fechados os parâmetros de senha, sessão, convite, recuperação e limites iniciais expressos nas 30 decisões. As opções técnicas com aprovação pendente foram destacadas na revisão. [Plano inicial preservado](AUTH_SECURITY_PLAN.md) · [30 decisões](AUTH_SECURITY_APPROVED_DECISIONS.md)

## Escopo definitivo

- Identidade, login, sessões, cadastro por convite, alteração e recuperação de senha, gestão de usuários, reativação, desativação e revogação. Primeiro ADM via comando local controlado.
- Equipes e seus membros, seis perfis e múltiplos papéis, concessões individuais e restrições explícitas dentro da matriz. Autorização administrativa centralizada, negação por padrão e efeito imediato de mudanças. A arquitetura prevê contexto de projeto sem administrar projetos reais nesta etapa.
- Auditoria de eventos de identidade e administração. Interfaces web da etapa em `apps/web`, sobre o Design System existente. O planejamento inclui evolução da preferência de tema para uso global.
- Itens fora do recorte: projetos reais e módulos funcionais posteriores, consulta geral de auditoria, 2FA, publicação, adoção de Redis sem necessidade comprovada e os 21 componentes adiados sem autorização específica.

## Documentos e evidências de planejamento

| Entrega | Documento |
|---|---|
| Decisões do responsável e conciliação com a baseline | [Decisões aprovadas](AUTH_SECURITY_APPROVED_DECISIONS.md) |
| Schema físico, ER e migration proposta | [Modelo físico](AUTH_SECURITY_DATA_MODEL.md) |
| Operações, schemas e proposta OpenAPI | [Contratos REST](AUTH_SECURITY_API_CONTRACTS.md) |
| Códigos, papéis e precedência | [Matriz granular](AUTH_SECURITY_PERMISSION_MATRIX.md) |
| Fronteiras web, credenciais, limites e auditoria | [Políticas](AUTH_SECURITY_POLICIES.md) |
| Sessões, tokens, transporte e bootstrap | [Fluxos e estados](AUTH_SECURITY_FLOWS.md) |
| Ativos, fronteiras e riscos | [Modelo de ameaças](AUTH_SECURITY_THREAT_MODEL.md) |
| Telas, componentes e estados | [Inventário de interfaces](AUTH_SECURITY_UI_INVENTORY.md) |
| Suítes, ambientes e regressões | [Plano de testes](AUTH_SECURITY_TEST_PLAN.md) |
| CA-AUTH-01 e 24 critérios complementares | [Critérios de aceite](AUTH_SECURITY_ACCEPTANCE_CRITERIA.md) |
| Resultados da revisão documental e decisões pendentes | [Revisão técnica](AUTH_SECURITY_TECHNICAL_REVIEW.md) |

## Backlog priorizado e ordem de implementação

Todas as tarefas abaixo são propostas. A sequência começa após o gate de autorização, com trabalho paralelo apenas entre frentes sem interface em alteração.

| Ordem | ID / prioridade | Entrega | Depende de | Critérios |
|---|---|---|---|---|
| 0 | TASK-SEC-00 / P0 | Revisar e aprovar schema, migration, API, matriz e políticas. Fechar decisões da revisão e destinatário do transporte local. | DEC-SEC-30 | CA-SEC-22/24 |
| 1 | TASK-SEC-01 / P0 | Persistência, catálogo fixo de seis perfis, privilégios de execução, transações, auditoria e isolamento do banco local. | 00 | CA-SEC-12/16/17/18 |
| 2 | TASK-SEC-02 / P0 | Política de e-mail e senha, corpus local, hashing, configuração, digests e bootstrap. | 01 | CA-SEC-01/05/18 |
| 3 | TASK-SEC-03 / P0 | Sessões, atividade, logout, revogação, CSRF, cookies, limitação e fronteira Next/Nest. | 01–02 | CA-SEC-04/06/07/09/19/20 |
| 4 | TASK-SEC-04 / P0 | Convites, alteração e recuperação de senha, transporte local e auditoria correspondente. | 01–03 | CA-AUTH-01; CA-SEC-02/03/05/08/09/16/20 |
| 5 | TASK-SEC-05 / P0 | Usuários, equipes, membros, papéis e sobreposições explícitas. Centro de política, proteção do último ADM e aplicação imediata. | 01–03 | CA-SEC-10 a 18 |
| 6 | TASK-SEC-06 / P0 | Contratos gerados e interface dos fluxos de identidade/gestão com os padrões da Etapa 02. | Contratos aprovados; integrar após 03–05 | CA-SEC-19/21/22 |
| 7 | TASK-SEC-07 / P0 | Integração e concorrência em PostgreSQL descartável, E2E local, acessibilidade, revisão defensiva e regressão de 86 casos. | 01–06 | CA-AUTH-01; CA-SEC-01 a 24 |
| 8 | TASK-SEC-08 / P1 | Evolução da preferência global de tema, conforme desenho aprovado e sem ampliar o inventário de componentes. | 00 e 06 | CA-SEC-21/23 |

A validação funcional da Etapa 03 fica separada da homologação final do MVP 1.0. Os 20 cenários com leitor de tela real do CA-DS-05 continuam obrigatórios antes desse marco. [Controle de homologação](TASK_BOARD.md#homologação-final-do-mvp-10)

## Dependências propostas

| Dependência | Uso e condição |
|---|---|
| NestJS, Express, Zod, Helmet, Swagger, Next.js, React, Tailwind, Lucide, Prisma e PostgreSQL | Reusar versões do lockfile atual. Alteração de versão ou adoção de nova biblioteca exige compatibilidade e revisão de dependências. |
| Argon2id | Selecionar implementação compatível com Node 24/Windows e CI Linux após medir plataforma, memória, concorrência, instalação e manutenção. Comparar API nativa suportada com biblioteca mantida. Nenhum pacote ou versão nova foi aprovado. |
| Biblioteca de transporte de e-mail | Preferir interface interna e capturador local. Seleção do cliente SMTP, configuração e credenciais de ambiente autorizado ficam para aprovação técnica. Não usar destinatários reais no desenvolvimento. |
| Corpus de senhas comprometidas | Fonte local com licença, versão, checksum, atualização, disponibilidade e tamanho aprovados. Nenhuma consulta externa com senha. |
| Redis e componentes adicionais | Sem necessidade comprovada no plano. Contadores em PostgreSQL são candidatos. Qualquer adição dos 21 itens do backlog do Design System requer autorização própria. |
| Infraestrutura e CI | Banco descartável para os testes futuros. PEN-001 a PEN-005 permanecem abertas, execução remota pendente e nova consulta de vulnerabilidades necessária antes da publicação oficial. |

## Arquivos previstos para a implementação futura

| Área | Mudanças previstas |
|---|---|
| API | Novos módulos sob `apps/api/src/` para identidade, autorização, usuários, equipes, auditoria e transporte, com testes ao lado da implementação. Extensões em `app.module.ts`, `environment.ts`, pontos do bootstrap, configuração e exemplo de ambiente conforme aprovação. |
| Banco | `apps/api/prisma/schema.prisma`, primeira pasta em `apps/api/prisma/migrations/`, fixtures exclusivamente de teste e comando local em área administrativa própria. O schema e a migration reais serão revisados antes de aplicação. |
| Web | Rotas App Router isoladas para identificação e administração, handlers BFF explícitos, cliente server-only, esquema de navegação e evolução de preferências conforme revisão. Reusar `apps/web/src/components/` e tokens existentes. Alterações de layout/preferência devem preservar a página técnica, o catálogo e suas regressões. |
| Contratos | Fonte OpenAPI na API, JSON e tipos em `packages/contracts/`, com verificação do script da fundação. |
| QA e execução | Suítes Vitest/Playwright para identidade e segurança local, configuração de testes, scripts e documentação. Manter as suítes anteriores e preservar a execução remota como autorização separada. |
| Manifestos | Alterar `package.json` e `pnpm-lock.yaml` somente quando a aprovação final incluir dependência ou script necessário. |

## Parecer técnico

O reteste de GATE-SEC-01 a GATE-SEC-03 permitiu iniciar os lotes. O aceite da etapa e a homologação final são registros futuros e separados. [Parecer do reteste](AUTH_SECURITY_TECHNICAL_REVIEW.md#reteste-após-aprovação-complementar--04122026)
