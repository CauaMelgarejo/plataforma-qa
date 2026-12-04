# Aprovações

| Gate | Escopo | Responsável pela decisão | Data | Estado |
|---|---|---|---|---|
| GATE 00 | Inventário e análise da fundação | Responsável pelo produto | 03/12/2026 | Análise entregue |
| GATE 01 | Contrato de saúde, política HTTP local e Prisma sem entidades de domínio | Responsável pelo produto | 03/12/2026 | Aprovado nesta conversa |
| GATE 02 | Implementação da fundação conforme plano aprovado | Responsável pelo produto | 03/12/2026 | Autorizado e implementado |
| GATE 03 | Validação técnica local e revisão | QA e revisão técnica | 03/12/2026 | Validação local realizada |
| GATE 04 | Aceite humano da Etapa 01 — Fundação Técnica | Responsável pelo produto | 03/12/2026 | **Concluída e aprovada com ressalvas** |
| Planejamento da Etapa 02 | Análise e planejamento do Design System | Responsável pelo produto | 03/12/2026 | Planejamento entregue e revisado. |
| Implementação da Etapa 02 | Verde-petróleo, 25 P0, oito P1 e catálogo local | Responsável pelo produto | 04/12/2026 | Autorizada após pré-validação visual. O aceite da entrega é uma decisão separada. |
| Aceite final da Etapa 02 | Relatórios de implementação, revisão independente e acessibilidade | Responsável pelo produto | 04/12/2026 | **Concluída e aprovada com ressalvas.** CA-DS-05 parcialmente verificado. |
| Planejamento da Etapa 03 | Análise e planejamento da Autenticação e Segurança | Responsável pelo produto | 04/12/2026 | Análise e planejamento autorizados. A implementação depende de aprovação específica do plano. |

O responsável aprovou o CA-FUND-010 após remediação, reconheceu os 56 testes aprovados e aceitou formalmente a ressalva do CA-FUND-022. O histórico de publicação anterior segue sem evidência suficiente. O aceite da ressalva registra a decisão humana e preserva essa classificação de evidência. A verificação offline de dependências exige nova consulta de vulnerabilidades antes da publicação oficial. A execução remota do GitHub Actions segue pendente. PEN-001 a PEN-005 continuam abertas.

[Decisões](DECISION_LOG.md) · [Matriz de aceite](REQUIREMENTS_TRACEABILITY.md) · [Plano da Etapa 02](DESIGN_SYSTEM_PLAN.md)

[Escopo autorizado](DESIGN_SYSTEM_AUTHORIZED_SCOPE.md) · [Pré-validação do protótipo](DESIGN_SYSTEM_PROTOTYPE_VALIDATION.md)

O aceite do Design System confirma a identidade verde-petróleo, os temas claro e escuro, a tipografia `system-ui`, os componentes em `apps/web`, o catálogo técnico local em Next.js e o recorte de 25 P0 e oito P1. O responsável reconheceu os seis critérios verificados e os 86 testes aprovados da última execução registrada, incluindo 56 regressões da fundação.

A ressalva do CA-DS-05 foi aceita formalmente. O critério permanece parcialmente verificado e os 20 cenários com leitor de tela real são obrigatórios antes da homologação final do MVP 1.0. A conformidade integral com WCAG 2.2 AA segue sem comprovação. [Parecer técnico histórico e roteiro assistivo](DESIGN_SYSTEM_ACCESSIBILITY_REPORT.md)

## Consolidação técnica da Etapa 03 — 04/12/2026

DEC-SEC-01 a DEC-SEC-30 e CA-SEC-01 a CA-SEC-24 foram aprovados pelo responsável. Modelo físico, contratos de API e políticas aguardam a revisão técnica final de DEC-SEC-30 e autorização específica de implementação. [Decisões aprovadas](AUTH_SECURITY_APPROVED_DECISIONS.md) · [Plano técnico](AUTH_SECURITY_IMPLEMENTATION_PLAN.md)

## Autorização definitiva condicionada — 04/12/2026

O responsável aprovou DEC-SEC-01 a DEC-SEC-30, RT-SEC-01 a RT-SEC-10, o escopo funcional, a matriz administrativa inicial e CA-SEC-01 a CA-SEC-24. A autorização permite iniciar a implementação após revisão inicial satisfatória. O gate está bloqueado por GATE-SEC-01 a GATE-SEC-03. O aceite de entrega será uma decisão humana posterior. [Diretrizes aprovadas](AUTH_SECURITY_APPROVED_DECISIONS.md#aprovação-técnica-de-diretrizes--04122026) · [Gate inicial](AUTH_SECURITY_TECHNICAL_REVIEW.md#gate-inicial-da-implementação--04122026)

## Desbloqueio do gate — 04/12/2026

O responsável aprovou os complementos GATE-SEC-01 a GATE-SEC-03 sem alterar as 40 decisões anteriores. O reteste da TASK-SEC-00 foi satisfatório, DEC-SEC-30 concluída e implementação iniciada conforme autorização condicionada. A obtenção integral do corpus continua dependente de autorização específica. [Reteste](AUTH_SECURITY_TECHNICAL_REVIEW.md#reteste-após-aprovação-complementar--04122026)

## Encaminhamento do aceite técnico local — 04/12/2026

O relatório da Etapa 03 registrou parecer **APROVADO COM RESSALVAS** no recorte local e encaminhou o aceite ao responsável. A aquisição integral do corpus requer autorização separada e destino dimensionado. [Relatório](AUTH_SECURITY_IMPLEMENTATION_REPORT.md) · [Critérios](AUTH_SECURITY_ACCEPTANCE_MATRIX.md)

## Aceite humano da Etapa 03 e autorização de planejamento da Etapa 04 — 04/12/2026

O responsável aprovou formalmente a Etapa 03 — Autenticação e Segurança **com ressalvas controladas, exclusivamente no recorte de desenvolvimento local**. Reconheceu 43 decisões aprovadas, 13 entidades implementadas, 40 operações REST, 12 telas, seis perfis, 122 testes aprovados, zero reprovados, zero ignorados e 19 dos 25 critérios tecnicamente aprovados.

CA-SEC-01, CA-SEC-05, CA-SEC-09, CA-SEC-19, CA-SEC-20 e CA-SEC-21 permanecem parcialmente verificados. A aprovação humana registra o aceite do recorte local e preserva as classificações técnicas e evidências. As sete verificações locais restantes continuam autorizadas e rastreadas na Etapa 03. Se um defeito impeditivo for confirmado, suspender o trabalho que dependa dele, corrigir no escopo autorizado e retestar.

A homologação, a utilização operacional e a publicação externa seguem pendentes. Continua vedado baixar o corpus integral nesta autorização. A política offline, a arquitetura modular e a restrição de bases fictícias a desenvolvimento e testes foram preservadas. PEN-001 a PEN-005, CA-FUND-022 e CA-DS-05 conservam seus estados.

Foi autorizada exclusivamente a análise e o planejamento da Etapa 04 — Projetos e Requisitos. Código, migrations e funcionalidades dependem de aprovação específica.

[Matriz técnica](AUTH_SECURITY_ACCEPTANCE_MATRIX.md) · [Auditoria complementar](AUTH_SECURITY_COMPLEMENTARY_AUDIT_REPORT.md) · [Pendências locais](TASK_BOARD.md#verificações-locais-remanescentes-da-etapa-03) · [Homologação](OPERATIONAL_HOMOLOGATION_BACKLOG.md) · [Plano da Etapa 04](PROJECTS_REQUIREMENTS_PLAN.md)

## Consolidação das decisões da Etapa 04 — 04/12/2026

O responsável aprovou integralmente DEC-PRJ-01 a DEC-PRJ-30, incluindo campos de projetos e a matriz inicial de permissões contextualizadas. Autorizou exclusivamente análise, revisão técnica e documentação. As 25 propostas complementares de aceite, decisões residuais e a autorização de desenvolvimento aguardam deliberação. Persistem os três critérios oficiais e suas dependências futuras. [Decisões consolidadas](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Detalhamento](PROJECT_REQUIREMENTS_IMPLEMENTATION_PLAN.md) · [Parecer](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md)

## Autorização definitiva de desenvolvimento condicionada — Etapa 04

O responsável confirmou DEC-PRJ-01 a DEC-PRJ-30, aprovou RT-PRJ-01 a RT-PRJ-26, as matrizes inicial e complementar e os 25 critérios adicionais. As diretrizes de G04-01 a G04-04 estão aprovadas e os três critérios oficiais preservados. A implementação depende de gate satisfatório, dependências impeditivas resolvidas e evidência registrada. A revisão classificou o início como bloqueado pela falta de regra executável para recuperação excepcional e outras deliberações de autorização e responsabilidade. A aprovação das 56 decisões permanece registrada. [Registro de decisões](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Gate técnico](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#gate-inicial--autorização-definitiva-condicionada)

## Aprovação complementar da Etapa 04

O responsável aprovou GATE-PRJ-01 a GATE-PRJ-04 e preservou as 56 decisões anteriores, os 28 critérios e a autorização condicionada de implementação. A recuperação excepcional tem emissor e condições aprovados. O reteste solicita exclusivamente a fonte das concessões especiais exigidas por GATE-PRJ-03. Não há nova deliberação sobre as quatro regras já aprovadas. [Reteste](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#reteste-após-a-aprovação-complementar)

## Revisão de escopo de permissões — Etapa 04

A autorização desta rodada cobre exclusivamente análise e proposta. A execução funcional fica suspensa até apreciação do RBAC. Mantêm-se registradas as aprovações anteriores, inclusive a atribuição das autoridades especiais ao responsável pelo produto. A proposta identifica o que seria substituído em aprovação futura. [Proposta RBAC](PERMISSIONS_SIMPLIFICATION_PROPOSAL.md)

## Aprovação do modelo simplificado — Etapa 04

A matriz RBAC, as substituições e a revisão de critérios foram aprovadas. O reteste permite a retomada no recorte local. Publicação, CASE, EXEC e Etapa 05 seguem fora da autorização. [Reteste](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#reteste-do-gate-revisado-para-rbac--04122026)

## Aceite humano da Etapa 04 — 04/12/2026

O responsável pelo produto aprovou com ressalvas a entrega local de Projetos e Requisitos. Permanecem nove critérios tecnicamente verificados e 19 parcialmente verificados, com evidências e pendências preservadas. O aceite autoriza apenas análise e planejamento da Etapa 05. Implementação, migrations e publicação requerem as autorizações aplicáveis. [Matriz técnica](PROJECT_REQUIREMENTS_ACCEPTANCE_MATRIX.md) · [Plano da Etapa 05](STAGE_05_TEST_CASES_PLAN.md)

## Autorização da Etapa 05.1 — CASE — 04/12/2026

Autorizado o núcleo CASE após revisão técnica direcionada no recorte local, incluindo cenários tradicional/BDD, etapas, aprovação, ciclo de vida, histórico, classificações e complexidades, vínculos com requisitos, cobertura real, controles RBAC e interfaces. A autorização preserva os lotes LIB, DATA, PLAN e EXEC para decisões posteriores, bem como os gates e pendências existentes. [Plano e consolidação](STAGE_05_TEST_CASES_PLAN.md)
