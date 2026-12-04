# Etapa 04 — Plano de implementação para aprovação técnica

**Data:** 04/12/2026. **Estado:** autorização de implementação condicionada. Estão aprovadas as 30 decisões de negócio, as 26 definições anteriores, GATE-PRJ-01 a 04, as matrizes e os 25 critérios adicionais. O reteste permanece bloqueado somente na origem das concessões especiais de GATE-PRJ-03. Nenhum lote funcional foi iniciado. [Decisões](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Gate atual](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#reteste-após-a-aprovação-complementar)

## Escopo definitivo

- Projetos com responsável principal, código estável, identidade opcional, profundidade configurável, gestão de membros e equipes associadas. Equipes informam vínculo organizacional. A autorização permanece individual.
- Autorização contextual em um único motor NestJS, com perfis múltiplos, vínculo vigente, delegação controlada, restrições prioritárias e guarda de gestor efetivo. Preservar integralmente a guarda administrativa global atual.
- Árvore de módulos do mesmo projeto com ordem manual, limite por projeto, validação de subárvore e transições autorizadas. Projetos, módulos e requisitos arquivados conservam dados históricos.
- Requisitos com prioridade, regras e critérios estruturados, histórico e matriz por projeto. Cobertura N/D até CASE. Os arquivos, exportações, cenários e bloqueios de execução têm aceite real apenas nos consumidores futuros.
- BFF Next de mesma origem, NestJS, PostgreSQL/Prisma e OpenAPI versionado. Reutilizar 33 componentes e padrões aprovados do Design System, respeitar tema claro/escuro e preferência de sistema. Capturar auditoria necessária às operações próprias sem consulta geral.
- Planos, suítes, biblioteca, massas, ciclos, execuções, cronômetros, bugs, retestes, Kanban, indicadores completos, relatórios, integrações externas, IA e Etapa 05 seguem fora deste recorte.

## Índice do detalhamento

| Entrega | Documento |
|---|---|
| 30 decisões, relação com sete questões iniciais e mudanças de escopo | [Decisões aprovadas](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) |
| Diagrama, entidades, dicionário, schema Prisma e migration candidata, identificadores e histórico físico | [Modelo de dados](PROJECT_REQUIREMENTS_DATA_MODEL.md) |
| Hierarquia, alternativas, concorrência, movimento e ordenação | [Árvore de módulos](PROJECT_REQUIREMENTS_HIERARCHY_RULES.md) |
| Precedência, capacidades, delegação, proteção de último gestor e integração com a Etapa 03 | [Matriz de permissões](PROJECT_REQUIREMENTS_PERMISSION_MATRIX.md) |
| Operações REST, DTOs, rota BFF, respostas e erros | [Contratos](PROJECT_REQUIREMENTS_API_CONTRACTS.md) |
| Estados, decisões de borda, histórico funcional e catálogo de auditoria | [Ciclo de vida](PROJECT_REQUIREMENTS_LIFECYCLE.md) |
| Páginas, abas, formulários, modais, acessibilidade e responsividade | [Inventário de interfaces](PROJECT_REQUIREMENTS_UI_INVENTORY.md) |
| Unidade, PostgreSQL, HTTP, Chromium, regressões, visual e performance | [Plano de testes](PROJECT_REQUIREMENTS_TEST_PLAN.md) |
| Três critérios oficiais, 25 propostos, cenários e evidências | [Critérios](PROJECT_REQUIREMENTS_ACCEPTANCE_CRITERIA.md) |
| Dependências, riscos, resultados das revisões e decisões pendentes | [Revisão técnica](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md) |

## Backlog priorizado e ordem de implementação

| Ordem e ID | Prioridade | Entrega futura | Dependências | Evidência de término |
|---|---|---|---|---|
| 0 · TASK-PRJ-00 | P0 | Liberar gate do modelo, contrato e autorização | Definição da fonte de concessões expressas de GATE-PRJ-03 e reteste aplicável | Gate satisfatório com evidência e aplicação da autorização condicionada já registrada |
| 1 · TASK-PRJ-01 | P0 | Validar pré-condições da Etapa 03 e materializar modelo aprovado, índices e constraints aditivos | 00, evidência exigida no gate e banco descartável autorizado | Schema validado, migration comprovada em vazio e sobre Etapa 03, dados e privilégios preservados |
| 2 · TASK-PRJ-02 | P0 | Motor contextual, projeto e associação de gestor inicial; membros/equipes, política e delegação | 01, G04-01; revisão de interseção com operações globais da Etapa 03 | 403/404 conforme escopo, negação padrão, isolamento de coleções, vínculo, negações e guarda concorrente de ADM e gestores |
| 3 · TASK-PRJ-04 | P0 | Árvore, ordenação, profundidade e transições de projeto e módulo | 02, G04-02/03 | Tabelas e árvore exercitadas com corrida e rollback. Conflitos previsíveis, nenhuma referência cruzada |
| 4 · TASK-REQ-01 | P0 | Requisitos, regras, critérios, histórico, matriz e estados | 02/04 e G04-02/03 | Conflitos de revisão, histórico e auditoria coerentes; cobertura N/D; denominador exclui arquivados |
| 5 · TASK-PRJ-03 | P1 | Integrar BFF, OpenAPI, tipos e telas por fatia. Validar acessibilidade, UI e segurança em todas as superfícies | 02 e 04/REQ-01 por fatia, G04-04 | Fluxos em Chromium nos temas e teclado, listas com filtros preservados e nenhuma exposição de recurso sem autorização |
| 6 · TASK-PRJ-05 | P0 | Encerrar verificação local e preparar aceite humano | TASK-PRJ-01/02/04, TASK-REQ-01 e TASK-PRJ-03 | Reexecução da baseline de 122, testes novos orientados por risco, lint/formatação/tipagem/build, contrato, performance e evidência por critério |
| Posterior · CASE/EXEC/AUD | Fora da etapa | Integrar vínculos bidirecionais, guarda de novas execuções, arquivos/exportações e consulta geral de auditoria nos módulos titulares | Aprovações das etapas respectivas | Evidências futuras para aspectos ainda incompletos de CA-REQ-01, CA-PRJ-01 e CA-ACL-01 |

O ID TASK-PRJ-03 representa integração de forma transversal por fatia e preserva seu significado no plano inicial. O lote de verificação local antecede o aceite da etapa. Gates operacionais da Etapa 03 preservam sua trilha e não são incorporados como se estivessem concluídos. O avanço de um lote depende somente das decisões e evidências que afetam suas operações, além da autorização explícita aplicável.

## Arquivos previstos para alteração após autorização

| Área | Arquivos e lugares candidatos | Motivo e verificação |
|---|---|---|
| Persistência | `apps/api/prisma/schema.prisma`, nova pasta de migration em `apps/api/prisma/migrations/`, cliente gerado pelo fluxo existente | Entidades, relações inversas, guardas SQL e índices. Preservar migrations anteriores e validar contra banco com Etapa 03 |
| Backend | `apps/api/src/projects/`, `apps/api/src/requirements/`, `apps/api/src/app.module.ts`, configuração OpenAPI existente | Domínio, DTOs, serviços, controladores e registros de contrato |
| Autorização e auditoria | `apps/api/src/administration/authorization.ts`, serviço administrativo e fluxos que alteram a autoridade, fronteira de identidade quando necessário, infraestrutura de correlação/auditoria | Motor único, bloqueios, reavaliação pós-mudança e trilha da mutação. Preservar permissões, oito operações essenciais e retornos da Etapa 03 |
| Web | `apps/web/src/app/(identidade)/`, `apps/web/src/features/projects/`, `apps/web/src/features/requirements/`, `apps/web/src/lib/identity-transport.ts`, composição existente do Design System | Rotas, formulários, árvore e estados, com permissões sempre aplicadas no backend |
| Contratos | `packages/contracts/openapi.json` e `packages/contracts/src/openapi.generated.ts` pelo fluxo oficial e tipos auxiliares somente se necessários | Artefatos derivados, sem edição manual do gerado |
| Qualidade | Suítes locais em `apps/api/src/` e `tests/`, ou reutilização das configurações existentes quando compatíveis | Provas novas e regressões sem relaxar 122 casos históricos |
| Governança | `docs/development-control/` e documentação oficial afetada | Rastreabilidade, resultados reais, decisão de aceite e pendências |

O recorte aprovado mantém os seis perfis, a política offline de senhas, PEN-001 a PEN-005, CA-FUND-022 e CA-DS-05 com seus 20 cenários assistivos pendentes. Nenhum artefato candidato deste plano foi aplicado ao runtime. [Aceite da Etapa 03](APPROVALS.md) · [Backlog operacional](OPERATIONAL_HOMOLOGATION_BACKLOG.md)
