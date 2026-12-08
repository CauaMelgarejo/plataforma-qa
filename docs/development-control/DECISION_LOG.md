# Registro de decisões de acompanhamento

O [registro oficial de decisões do produto](../06-development/DECISIONS.md) mantém as decisões de negócio e infraestrutura. Este documento registra os gates de desenvolvimento.

| ID | Data | Decisão | Estado |
|---|---|---|---|
| DEC-G04-01 | 03/12/2026 | Aprovar formalmente a Etapa 01 — Fundação Técnica com ressalvas. Aprovar CA-FUND-010 após correção, regressão e revisão independente. Reconhecer os 56 testes aprovados. | Aprovada pelo responsável |
| DEC-G04-02 | 03/12/2026 | Aceitar CA-FUND-022 com ressalva. O histórico de publicação anterior permanece sem evidência suficiente. | Aprovada pelo responsável |
| DEC-G04-03 | 03/12/2026 | Realizar nova consulta de vulnerabilidades antes da publicação oficial. A verificação offline anterior registra resolução e compatibilidade das dependências. | Condição de publicação registrada |
| DEC-G04-04 | 03/12/2026 | Manter pendente a execução remota do GitHub Actions e abertas PEN-001 a PEN-005. | Pendências confirmadas |
| DEC-DS-01 | 03/12/2026 | Autorizar análise e planejamento da Etapa 02 — Design System. A implementação depende da aprovação específica da proposta. | Planejamento autorizado |

[Aprovações](APPROVALS.md) · [Plano da Etapa 02](DESIGN_SYSTEM_PLAN.md)

## Propostas iniciais — Etapa 02

| ID proposto | Proposta | Estado |
|---|---|---|
| DEC-DS-02 | Verde-petróleo como candidata inicial, com índigo sobre ardósia como alternativa e tipografia provisória do sistema. | Verde-petróleo e tipografia `system-ui` aprovados. |
| DEC-DS-03 | Preferência do sistema como padrão. Seletor manual e persistência sujeitos a aprovação. | Temas claro e escuro aprovados. Persistência registrada em DEC-DS-06. |
| DEC-DS-04 | Primitivos em apps/web, catálogo local Next e Storybook como alternativa condicionada a prova técnica. | Componentes em `apps/web` e catálogo local Next.js aprovados. |
| DEC-DS-05 | Núcleo P0, P1 seletivo, WCAG 2.2 AA no recorte e preservação dos 56 testes da fundação. | Recorte e regressões aceitos. CA-DS-05 parcialmente verificado. |

## Autorização e execução da Etapa 02

| ID | Data | Registro |
|---|---|---|
| DEC-DS-06 | 04/12/2026 | Responsável aprovou a identidade A, o recorte com 25 P0 e oito P1, persistência de tema e catálogo local. Storybook permanece fora do recorte. |
| DEC-DS-07 | 04/12/2026 | Pré-validação passou no Chromium local. Aceite final depende da execução integrada e decisão humana. |
| DEC-DS-08 | 04/12/2026 | O responsável aprovou formalmente a Etapa 02 com ressalvas e reconheceu os 25 P0, oito P1, seis critérios verificados e os 86 testes aprovados na execução registrada, incluindo 56 regressões da fundação. Os 21 itens adiados seguem no backlog. |
| DEC-DS-09 | 04/12/2026 | O responsável aceitou formalmente a ressalva do CA-DS-05. O critério permanece parcialmente verificado. Evidências dos 20 cenários com leitor de tela real são obrigatórias antes da homologação final do MVP 1.0. O relatório de acessibilidade e o roteiro ficam preservados. |

[Escopo](DESIGN_SYSTEM_AUTHORIZED_SCOPE.md) · [Pré-validação](DESIGN_SYSTEM_PROTOTYPE_VALIDATION.md)

## Autorização de planejamento da Etapa 03

| ID | Data | Registro |
|---|---|---|
| DEC-AUTH-01 | 04/12/2026 | O responsável autorizou exclusivamente a análise e o planejamento da Etapa 03 — Autenticação e Segurança. A implementação depende da aprovação específica do planejamento. |

## Consolidação da Etapa 03 — 04/12/2026

O responsável aprovou DEC-SEC-01 a DEC-SEC-30 e reconheceu CA-SEC-01 a CA-SEC-24 como complementares ao CA-AUTH-01. As regras aprovadas preservam os identificadores oficiais de AUTH, ACL e AUD. O detalhamento técnico substitui as propostas iniciais nos pontos correspondentes. [Decisões](AUTH_SECURITY_APPROVED_DECISIONS.md) · [Revisão DEC-SEC-30](AUTH_SECURITY_TECHNICAL_REVIEW.md)

Na autorização definitiva, o responsável aprovou RT-SEC-01 a RT-SEC-10 e condicionou o início dos lotes à revisão inicial satisfatória. Os resultados de TASK-SEC-00 registram GATE-SEC-01 a GATE-SEC-03 como escolhas ainda abertas, sem reabrir as 40 decisões aprovadas. [Registro do gate](AUTH_SECURITY_TECHNICAL_REVIEW.md#gate-inicial-da-implementação--04122026)

GATE-SEC-01 a GATE-SEC-03 foram decididas pelo responsável. O reteste de DEC-SEC-30 fechou TASK-SEC-00 e liberou os lotes já autorizados. [Decisões complementares](AUTH_SECURITY_APPROVED_DECISIONS.md#aprovação-complementar--04122026)

O encerramento técnico local da implementação registrou 115 testes aprovados, 13 critérios aprovados e 12 parcialmente verificados. O parecer técnico está separado do aceite humano. [Evidências](AUTH_SECURITY_TEST_REPORT.md)

## Aceite local da Etapa 03 e planejamento da Etapa 04 — 04/12/2026

| Registro | Decisão do responsável |
|---|---|
| DEC-AUTH-02 | Aceite humano da Etapa 03 com ressalvas e restrito ao desenvolvimento local. Reconhece as 43 decisões anteriores e o resultado posterior de 122 testes aprovados, 19 critérios aprovados e seis parcialmente verificados. A classificação técnica permanece na matriz. |
| DEC-AUTH-03 | A conclusão das verificações locais remanescentes continua autorizada. Homologação exige evidência de encerramento por item. Preservar política offline e arquitetura modular do corpus, com base fictícia restrita a desenvolvimento e testes e aquisição integral condicionada à autorização específica. |
| DEC-ET04-01 | Autoriza exclusivamente a análise e o planejamento de Projetos e Requisitos. Desenvolvimento, migrations e aceite ficam sujeitos às aprovações aplicáveis. Os identificadores D-PRJ/D-REQ do plano são propostas em revisão. |

[Aprovação formal](APPROVALS.md) · [Matriz técnica](AUTH_SECURITY_ACCEPTANCE_MATRIX.md) · [Plano da Etapa 04](PROJECTS_REQUIREMENTS_PLAN.md)

## Aprovação de escopo da Etapa 04 — 04/12/2026

DEC-PRJ-01 a DEC-PRJ-30 registram as 30 decisões oficiais do responsável. As sete perguntas do plano inicial foram conciliadas sem sobrescrever IDs. As decisões pendentes são especificações residuais de autorização, ciclos de vida, persistência, contratos e aceite. O gate de implementação continua à espera de decisão expressa. [Registro oficial](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Decisões ainda necessárias](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#deliberações-pendentes)

### Decisões complementares e gate inicial

RT-PRJ-01 a RT-PRJ-26 foram confirmadas pelo responsável e conciliadas sem renumerar decisões ou critérios. G04-01 a G04-04 estão fechados quanto às diretrizes expressas. A autorização condicionada não liberou o gate diante das lacunas GATE-PRJ-01 a GATE-PRJ-04. [Registro das 56 decisões](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Deliberações específicas](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#deliberações-específicas-para-liberar-os-lotes)

### Aprovação complementar da Etapa 04

GATE-PRJ-01 a GATE-PRJ-04 foram aprovados na forma registrada. Para GATE-PRJ-04, prevalece a alternativa Média quando a prioridade for omitida na criação. Ed25519 offline foi selecionado no desenho de recuperação, com autoridade já aprovada e validação sintética, sem provisionamento real. A origem das concessões nominadas de GATE-PRJ-03 permanece para decisão única. [Decisões consolidadas](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Reteste](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#reteste-após-a-aprovação-complementar)

### Histórico da autoridade especial e proposta de revisão de escopo

O responsável pelo produto aprovou posteriormente ser a autoridade concedente e revogadora dos poderes expressos de designação de gestores, delegação específica e administração de restrições globais por registros nominativos assinados, como complemento de GATE-PRJ-03. Essa autorização permanece no histórico. Em seguida, o responsável suspendeu a execução funcional e autorizou análise de uma proposta RBAC simplificada. As substituições descritas na proposta dependem de decisão humana e só terão efeito depois do novo aceite. [Proposta RBAC](PERMISSIONS_SIMPLIFICATION_PROPOSAL.md)

## Aprovação do RBAC simplificado — 04/12/2026

A autoridade humana aprovou substituições expressas para Projetos e Requisitos. O desenho de poderes especiais fica como evidência histórica. [Decisões e rastreio](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md#aprovação-do-rbac-e-substituições--04122026)

## Aceite da Etapa 04 e autorização de planejamento da Etapa 05 — 04/12/2026

Entrega local aprovada com ressalvas. Os 19 critérios parciais e os nove verificados mantêm suas classificações. A revisão de escopo e as propostas da Etapa 05 aguardam aprovação e só poderão ser implementadas após autorização específica. [Aceite](APPROVALS.md#aceite-humano-da-etapa-04--04122026) · [Plano](STAGE_05_TEST_CASES_PLAN.md)

## Decisões autorizadas e escolhas técnicas da Etapa 05.1 — 04/12/2026

O escopo aprovado cobre exclusivamente CASE e a integração de cobertura com REQ. A implementação usa catálogos por projeto, mantém complexidade padrão 1 disponível, preserva rótulos históricos de classificação e aplica nova aprovação após mudanças efetivas de conteúdo ou vínculo. A relação vigente e as associações encerradas têm a mesma fronteira de autorização. Resultados de execução permanecem indisponíveis até EXEC. [Consolidação](STAGE_05_TEST_CASES_PLAN.md#consolidação-autorizada--etapa-051)

## Diretriz de dois perfis — 08/12/2026

O destino aprovado é um perfil por conta. QA administra e atua globalmente nos módulos implementados. Visualizador consulta os dados funcionais de todos os projetos e usa o autoatendimento da própria conta. Os vínculos permanecem organizacionais. A autorização no NestJS mantém negação por padrão e a guarda transacional passa a proteger o último QA ativo quando o novo modelo entrar em vigor.

| Decisões e critérios anteriores impactados | Substituição aprovada |
| --- | --- |
| DEC-SEC-02, DEC-SEC-03, DEC-SEC-20, RT-SEC-04/05, CA-SEC-10 e CA-SEC-12 a 15 | Perfil único, sem catálogo operacional de concessões individuais, regras ALLOW/DENY ou convites delegados. Proteção do último QA ativo e decisão de autorização atualizada depois do commit. Convite, sessões e demais controles de identidade continuam. |
| DEC-PRJ-07/08, RT-PRJ-05, RN-ACL-01, CA-ACL-01 e CA-PRJ-04/07/08 | QA e Visualizador passam a ter alcance funcional global conforme o perfil. Vínculo de projeto ou equipe permanece organizacional. Relações e identificadores continuam limitados ao projeto real do recurso. |
| Matriz CASE da Etapa 05.1, RN-CASE-01 e CA-CASE-01 | QA gerencia e aprova cenários. Visualizador consulta. Estados, guardas de domínio, cobertura, histórico e dependências de EXEC permanecem. |

Os relatórios históricos registram a política verificada à época. As novas expectativas de autorização exigem novas evidências. A análise não identificou uma classificação independente de sigilo por projeto no recorte local revisado. Arquivos privados, dados de autenticação e auditoria administrativa continuam sujeitos às suas restrições. A aprovação do alcance funcional não constitui homologação da confidencialidade de dados operacionais.

### Pré-condição de migração

Consulta SQL agregada, em transação somente leitura, na demonstração descartável de UX em loopback. Foram observadas 22 contas ativas, dois projetos fictícios e nenhum convite pendente. A consulta enumerou somente contagens.

| Perfil vigente | Contas | Diferença ou decisão |
| --- | ---: | --- |
| ADM | 1 | QA, conforme o mapa. Administração preservada e nomenclatura simplificada. |
| LQA | 1 | QA, conforme o mapa. Passa a ter administração da plataforma e alcance funcional global. |
| DEV | 1 | Visualizador, conforme o mapa. Passa a consultar projetos sem vínculo. |
| DEV + QA | 1 | O mapa aponta para dois destinos. A conta sintética não tem vínculo com o projeto de demonstração. QA faria a conta passar a administrar e atuar globalmente. |
| Sem perfil | 18 | Destino indefinido. O grupo inclui uma conta com ALLOW de convites vigente e nenhuma conta com DENY vigente nessa base. Atribuir Visualizador abre consulta global onde hoje o perfil funcional não concede leitura. |

O cadastro atual por convite cria a conta sem atribuir perfil. O corte precisa definir o destino das contas excepcionais já existentes e o perfil atribuído na aceitação de novas contas convidadas, inclusive convites legados ainda válidos em eventual base a migrar. Nenhuma base real foi consultada.

**Bloqueio:** o mapeamento fornecido é suficiente para contas com destino único e sem exceções, mas não resolve os destinos conflitantes nem as contas sem perfil. A implementação e a migration aguardam essa decisão, conforme as condições da autorização. Recomenda-se atribuição nominal para contas existentes com conflitos, exceções ou ausência de perfil e início de novas contas convidadas como Visualizador, com alterações de perfil feitas depois por QA. O corte deve preservar IDs, vínculos e trilha e comprovar a existência de QA ativo antes de ativar a política. [Questão aberta](OPEN_QUESTIONS.md#bloqueio-de-migração-para-dois-perfis)

## Transição local para dois perfis — 08/12/2026

As 19 contas sintéticas inventariadas foram desativadas pelo fluxo administrativo com motivo ACCESS_REVIEW. A migration versionada preservou usuários, vínculos e concessões históricas e preencheu o perfil das contas inativas com Visualizador. A inatividade preserva a ausência de acesso. O ensaio sobre uma cópia rejeitou a conta ativa ambígua e reverteu o schema. Na base local, dois QA e um Visualizador ativos foram mapeados. O corte registrou 22 eventos individuais e preservou dois projetos. Foram criadas outras duas contas por convite, uma com QA explícito e uma com Visualizador padrão.

A API consulta somente o perfil efetivo da conta. O papel do banco da demonstração perdeu escrita nas tabelas de vínculos de perfil e concessões antigas. A troca de perfil usa perfil esperado, motivo, lock e evento de auditoria. A reinicialização da demonstração gerou novas chaves locais, portanto as sessões de demonstração anteriores exigem novo login. A migração não autoriza tratamento de contas excepcionais em outras bases. [Rastreabilidade](REQUIREMENTS_TRACEABILITY.md#rastreabilidade-da-política-de-dois-perfis)

## Padrão visual ELOOM — 08/12/2026

O protótipo aprovado estabelece `#0F766E`, Plus Jakarta Sans, Space Grotesk, superfícies neutras e padrões compartilhados de controles, tabelas, formulários e navegação. Esta decisão atualiza a tipografia e os valores visuais de DEC-DS-02 e preserva a marca Plataforma QA, a arquitetura, o comportamento funcional e o histórico de aceite da Etapa 02. Azure Test Plans segue como referência funcional da Central de Testes. [Aceite](APPROVALS.md#aceite-do-protótipo-eloom--08122026)
