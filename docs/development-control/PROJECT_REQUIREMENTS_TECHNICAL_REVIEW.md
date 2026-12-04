# Etapa 04 — Revisão técnica final para deliberação

**Data:** 04/12/2026. Este documento preserva o parecer de planejamento e, ao final, registra a revisão do gate após a autorização condicionada. A revisão inclui inspeção do código e da evidência local. [Decisões](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Plano de implementação](PROJECT_REQUIREMENTS_IMPLEMENTATION_PLAN.md) · [Gate atual](#gate-inicial--autorização-definitiva-condicionada)

## Inspeção do repositório e revisão independente

| Revisão | Evidência inspecionada | Resultado |
|---|---|---|
| Arquitetura e documentação | Separação Next/Nest, módulo de administração, schema com 13 entidades, BFF, escopo e plano inicial | A solução cabe no monólito modular e usa o motor existente. A fronteira já é fechada e a expansão precisa de revisão explícita de rotas e atestação. A sequência preserva decisões, IDs e aceites anteriores. |
| NestJS, REST e autorização | Catálogo administrativo fechado, serviço transacional, DTOs, filtro HTTP e transporte | O motor filtra por `administrativeCodes` e não resolve contexto. O catálogo global lista permissões como `GLOBAL`, consultas de perfil projetam permissões associadas e a atribuição de perfis testa essas permissões com a função global. A ampliação exige separar escopos nessas três superfícies e preservar as DTOs de sessão/administração. Contratos distinguem destino invisível e ação negada sobre recurso visível. |
| PostgreSQL e Prisma | Validação de relações, índices, concorrência de hierarquia e integração com guarda administrativa | Referências compostas evitam vínculos cruzados. A preservação de gestor exige sincronizar mutações contextuais e globais, inclusive quando uma mudança global afeta vários projetos. Constraints específicas de índices/raízes podem requerer SQL complementar no draft. |
| Frontend, UX e QA | Componentes existentes, rota SSR, base de temas, estratégia de testes e auditoria da Etapa 03 | Alguns componentes trazem rótulos de catálogo. O plano prevê composição/adaptação controlada e paginação por cursor sem total inferido. Estados de teclado, foco, conflito e arquivado entram na verificação. CA-REQ-01, CA-PRJ-01 e CA-ACL-01 conservam prova futura nos pontos que dependem de consumidores. |

Três agentes independentes da consolidação central revisaram banco/hierarquia, NestJS/contratos/autorização e QA/frontend/UX. A revisão cruzada alinhou reordenação por âncora, revisões por agregado e título opcional de itens estruturados. A leitura dos testes de schema confirmou que a regressão verifica 20 capacidades globais nos vínculos de ADM e zero nos outros perfis. O desenho deve manter as concessões contextuais fora dessa projeção, inclusive ao listar papéis e atribuí-los. Migration, conferência do contrato executável e testes de runtime permanecem para etapa autorizada. [Motor](../../apps/api/src/administration/authorization.ts) · [Serviço administrativo](../../apps/api/src/administration/administration.service.ts) · [Regressão do catálogo](../../apps/api/src/database/identity-schema.integration.test.ts) · [Fronteira NestJS](../../apps/api/src/security/identity-boundary.ts) · [BFF](../../apps/web/src/lib/identity-transport.ts) · [Inventário de UI](PROJECT_REQUIREMENTS_UI_INVENTORY.md)

O PostgreSQL distingue NULL por padrão em índices únicos e oferece `NULLS NOT DISTINCT`; isso é relevante para os módulos raiz. Travas explícitas e CTEs recursivas sustentam a abordagem proposta, com ordem de aquisição e testes de contenção exigidos no lote de implementação. O Prisma documenta a revisão de SQL no rascunho de migration quando o schema declarativo precisa de complementação. [Índices únicos no PostgreSQL 17](https://www.postgresql.org/docs/17/indexes-unique.html) · [Travas](https://www.postgresql.org/docs/17/explicit-locking.html) · [Consultas recursivas](https://www.postgresql.org/docs/17/queries-with.html) · [Migrations personalizadas no Prisma 7](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/customizing-migrations)

## Dependências e efeito sobre os lotes

| Critério parcial da Etapa 03 | Impacto na Etapa 04 local | Evidência ou gate aplicável |
|---|---|---|
| CA-SEC-01 · bootstrap interativo | Uma conta inicial conhecida ajuda a preparar a prova; o serviço concorrente já tem evidência local. O novo domínio não depende de alterar o comando de bootstrap. | TASK-SEC-L01 continua aberto. Manter prova de serviço e conferir que a nova guarda não impede inicializar plataforma vazia. |
| CA-SEC-05 · corpus real | Operações PRJ/REQ usam identidade existente. Há dependência apenas se a prova envolver nova senha ou cadastro e, operacionalmente, antes do uso real. | Fixtures só em desenvolvimento/testes, login existente independente do corpus e novas senhas falham fechadas. HOM-01 continua aberto, sem download integral. |
| CA-SEC-09 · privacidade | O 202 de identidade não muda. A mesma direção de minimização vale para 403/404, filtros e diagnósticos contextuais. | Manter TASK-SEC-L04 e HOM-06/07 em suas trilhas. Verificar ausência de existência e conteúdo cruzado na nova API. |
| CA-SEC-19 · CSRF e fronteira | **Dependência direta.** A expansão da lista exige prova local das leituras e mutações do BFF, sessão e origem, e reforça as exclusões de SSR. | Priorizar casos relevantes de TASK-SEC-L02 antes de integrar a fronteira nova. HOM-03/04/08 exigidos antes de exposição/topologia operacional, não para prova em loopback. |
| CA-SEC-20 · limites | A Etapa 04 não redefine limites de identidade. Origem/contexto reais continuam como condição operacional. Leituras e comandos novos devem ter limites de entrada e paginação próprios aprovados no contrato. | TASK-SEC-L03 e HOM-05 ficam abertos. O perfil de carga contextual usa sessões existentes no ensaio principal, com login avaliado separadamente. |
| CA-SEC-21 · assistiva | Fluxos autenticados reutilizam temas, navegação, foco e feedback. É uma dependência de qualificação assistiva, sem comprovação por axe. | HOM-13/14 seguem obrigatórios nos seus marcos. Roteiro específico da árvore, matriz e formulários entra nos testes da Etapa 04. |

Prioridade antes de integrar a autorização contextual: demonstrar as negativas sensíveis pertinentes de TASK-SEC-L02 e os casos de integridade/concorrência de TASK-SEC-L07 que cobrem revogação e mutações administrativas. Depois, verificar o caminho conjunto de último ADM e último gestor, com alteração de conta, concessão global, papel ou vínculo. TASK-SEC-L06 orienta a taxonomia nova e TASK-SEC-L05 deve continuar rastreada caso a prova inclua revogação por mudança de senha. Não há evidência de defeito impeditivo preexistente para toda a Etapa 04. A integração da autoridade fica condicionada às decisões de G04-01 e ao resultado dessas verificações locais. Ao confirmar um defeito impeditivo, suspender o lote dependente, corrigir no escopo autorizado e retestar. [Quadro da Etapa 03](TASK_BOARD.md#verificações-locais-remanescentes-da-etapa-03) · [Auditoria complementar](AUTH_SECURITY_COMPLEMENTARY_AUDIT_REPORT.md) · [Backlog operacional](OPERATIONAL_HOMOLOGATION_BACKLOG.md)

## Riscos e evidência para encerramento

| Risco | Prioridade de planejamento | Mitigação a aprovar e demonstrar |
|---|---|---|
| Expor recurso por lista, busca, paginação, detalhe ou metadados de conflito | P0 | Consultas autorizadas desde o acesso aos dados, contextos validados por relação, respostas neutras e testes sintéticos entre dois projetos em cada família |
| Perder gestor efetivo por mutação global ou contextual em corrida | P0 | Predicado explícito, ordem única de travas, reavaliação de todos os projetos afetados e teste de concorrência com a guarda global existente |
| Mudar árvore e introduzir ciclo, filho transprojeto ou profundidade inválida | P0 | FK composta, unicidade ativa, validação de subárvore e travamento do projeto com teste de alterações concorrentes |
| Travar a recuperação de arquivado ou alterar o histórico por exceção informal | P1 | Política expressa de reativação, conflito de nomes e recuperação sem gestor; testes para não liberar mutações de arquivados |
| Perder edições ou registrar informação sensível em auditoria | P1 | Revisão otimista, histórico e evento no mesmo commit, metadados por allowlist e verificação de rollback |
| Exibir cobertura fictícia ou afirmar validação integral antes de CASE/EXEC | P1 | N/D tipado, contagem de ativos verificável e rastreabilidade das evidências futuras |
| Superestimar acessibilidade ou capacidade por massa irreal | P1 | Testes manuais e assistivos onde aplicável e carga local representativa com P95 por operação e dados sintéticos |

## Deliberações pendentes

| Gate | Deliberação solicitada | Proposta submetida | Parte que depende da decisão |
|---|---|---|---|
| G04-01 · autoridade | Capacidades essenciais do gestor, exigência na mesma conta, papel da designação `isManager`, autoridade inicial do criador se houver restrição, escopo de negações globais aplicáveis, delegação e papéis/capacidades sem atribuição (reativação, ordem, profundidade, equipes, transferências, subações de itens) | Uma conta ativa, vínculo vigente designado e capacidades efetivas de consulta, edição, membros e política; restrição aplicável vence sempre; delegação menor ou igual à autoridade expressa. Se inicialização não satisfizer o predicado, falhar atomicamente. Incluir recuperação expressa de arquivado sem gestor na decisão de G04-02 | Autorização, catálogo, criação, membros, mutações administrativas e integração com Etapa 03 |
| G04-02 · transições | Trabalho ativo, retirada/desativação de responsável, reativação sem gestor, vínculos em arquivados, conflitos de nome, pai/módulo arquivado e módulos com requisitos ativos | Transações explícitas e bloqueio de mutações ordinárias em arquivados, com eventual recuperação administrativa sujeita a política expressa. Adotar as propostas da tabela de ciclo de vida somente após decisão | Arquivamento, reativação, gestão de vínculos, transferência e guardas de consumidores |
| G04-03 · dados e hierarquia | Normalização, formatos e limites, valores padrão ainda candidatos, teto configurável, contagem de arquivados, ordem, chaves e semântica de sequência e edição | Modelo aditivo com relação de pai, revisão de árvore, FK composta e numeração transacional por projeto/tipo. Confirmar semânticas do dicionário, limites físicos e estratégia de histórico antes de materializar | Migration, DTOs, árvore, cálculo de níveis, identificadores e requisitos |
| G04-04 · interfaces e aceite | Ratificar os contratos/erros/paginação, estratégia BFF/SSR de leitura, inventário, composição de UI, massa e 25 critérios complementares | Lista fechada, acesso direto ao Nest vedado ao navegador, sem ampliar a fronteira SSR implicitamente. Revisar os 25 critérios, preservar os três oficiais e autorizar expressamente os lotes escolhidos | Contrato executável, BFF/SSR, frontend, validação por critério e implementação autorizada |

Os gates tratam apenas o que a aprovação das 30 decisões deixou em aberto. O formato visual dos códigos, os valores de validação propostos e as capacidades não especificadas ainda não são regras aprovadas. A cobertura de CASE e provas futuras de EXEC, arquivos e exportação ficam em suas trilhas e não antecipam implementação. [Permissões](PROJECT_REQUIREMENTS_PERMISSION_MATRIX.md) · [Ciclo de vida](PROJECT_REQUIREMENTS_LIFECYCLE.md) · [Modelo](PROJECT_REQUIREMENTS_DATA_MODEL.md) · [Critérios](PROJECT_REQUIREMENTS_ACCEPTANCE_CRITERIA.md)

## Parecer técnico

Verificação documental concluída em 04/12/2026. Foram conferidos os 11 documentos, os textos das 30 decisões contra o anexo, 49 operações REST únicas, 26 capacidades referenciadas na matriz, os 28 critérios, 10 modelos e 10 tabelas candidatas. Os links locais e `git diff --check` passaram. Os hashes dos 165 arquivos de base observados, incluindo executáveis, testes e relatórios históricos, permaneceram idênticos. Essa conferência preserva a evidência histórica dos 122 testes, sem nova execução.

**Detalhamento apto para deliberação, com condições para início.** As decisões funcionais estão consolidadas e o desenho é compatível em nível documental com a arquitetura existente. Definição verificável de gestor efetivo, precedência contextual, regras de recuperação e contratos precisam do fechamento dos gates que afetam cada lote. A autorização de implementação continua pendente.

**STATUS: AGUARDANDO APROVAÇÃO TÉCNICA FINAL E AUTORIZAÇÃO DE IMPLEMENTAÇÃO DA ETAPA 04 — PROJETOS E REQUISITOS.**

## Gate inicial — autorização definitiva condicionada

**Data:** 04/12/2026. **Resultado: BLOQUEADO para iniciar os lotes funcionais.** G04-01 a G04-04 estão fechados nos pontos expressamente confirmados em RT-PRJ-01 a RT-PRJ-26. A autorização de implementar permanece válida sob condição. O procedimento de recuperação excepcional, requerido por RT-PRJ-09 e pela seção 21, ainda carece de uma regra autorizada de execução. [Registro das 56 decisões](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md#autorização-definitiva-condicionada--04122026) · [Aprovações](APPROVALS.md)

A leitura independente de requisitos e autorização confirmou a matriz complementar e o predicado de gestor. A revisão de dados confirmou o desenho físico e identificou a diferença entre as relações simples do fragmento Prisma e as FKs compostas acrescentadas pelo DDL. O cenário de recuperação não consta entre as 49 operações REST e nenhum perfil pode ser inferido para o executar. Identificá-lo agora é uma divergência rastreada em relação à contagem de planejamento.

| Nº | Item da revisão obrigatória | Classificação | Justificativa e evidência |
|---|---|---|---|
| 01 | Modelo físico | Satisfatório com ressalvas não impeditivas | Dez entidades coerentes com o recorte; guardas finais da responsabilidade e da recuperação tratadas nos itens de ciclo de vida e autoridade. [Modelo](PROJECT_REQUIREMENTS_DATA_MODEL.md) |
| 02 | Schema Prisma candidato | Satisfatório com ressalvas não impeditivas | Validado em arquivo temporário via `prisma validate --schema`, com as relações inversas do fragmento. 23 modelos no total. FKs compostas têm integração posterior com o SQL complementar. |
| 03 | Migration proposta | Sem evidência suficiente | `prisma migrate diff --from-empty --to-schema … --script` gerou DDL para 23 tabelas. A saída declara FKs simples para pai de módulo e módulo do requisito; as FKs compostas estão no SQL documental adicional. Falta testar aplicação, equivalência e drift no PostgreSQL descartável no lote autorizado. |
| 04 | Integridade referencial | Satisfatório com ressalvas não impeditivas | DDL documental prevê pares projeto/recurso para pai e módulo de requisito, com referências restritas. Verificação de constraints no banco fica para o lote de dados. |
| 05 | Restrições de unicidade | Satisfatório com ressalvas não impeditivas | Código global preservado, índices parciais para nomes ativos e `NULLS NOT DISTINCT` para irmãos raiz. Comparação segue trim e equivalência de caixa, mantendo espaços internos e acentos. |
| 06 | Hierarquia | Satisfatório com ressalvas não impeditivas | Raiz 1, padrão dez, teto 30, inclusão de arquivados e regra de altura da subárvore confirmados. Ordenação por âncora no mesmo conjunto de irmãos. [Hierarquia](PROJECT_REQUIREMENTS_HIERARCHY_RULES.md) |
| 07 | Controle de concorrência | Satisfatório com ressalvas não impeditivas | Revisões de agregados e ordem única de travas avaliada. As corridas do domínio novo serão comprovadas na implementação autorizada. |
| 08 | Identificadores sequenciais | Satisfatório | UPSERT transacional por projeto/tipo, quatro dígitos mínimos sem truncar, lacunas permitidas, sem reaproveitamento de número histórico. |
| 09 | Histórico de requisitos | Satisfatório com ressalvas não impeditivas | Subitens e histórico compatíveis com revisão do requisito e escrita atômica; permissões append-only e rollback exigem prova no banco descartável. |
| 10 | Arquivamento e reativação | Bloqueado | Regras ordinárias e vínculos arquivados já aprovados. Falta procedimento de recuperação excepcional e política de responsável desativado durante o arquivamento. [Ciclo de vida](PROJECT_REQUIREMENTS_LIFECYCLE.md) |
| 11 | Matriz granular de permissões | Bloqueado | Perfis da matriz complementar registrados. Atribuições específicas remanescentes cobrem recuperação, designação de gestores, leitura própria de módulos e alcance de consultas auxiliares. [Matriz](PROJECT_REQUIREMENTS_PERMISSION_MATRIX.md) |
| 12 | Proteção do último gestor | Satisfatório | Predicado de uma única conta ativa designada com quatro capacidades efetivas está aprovado na seção 15. Criação atômica e rejeição quando houver restrição impeditiva estão em RT-PRJ-03/04. |
| 13 | Integração com o último ADM | Satisfatório com ressalvas não impeditivas | Ordem proposta é guarda global existente, projetos em ordem de UUID e agregado. Preservar projeção do catálogo e as 20 capacidades históricas de ADM. As duas guardas em uma mesma mutação ainda são prova futura. |
| 14 | Contratos REST | Bloqueado | 49 operações candidatas verificadas. A recuperação aprovada condicionalmente carece de contrato e autoridade, sem incorporar rota implícita à reativação comum. [Contratos](PROJECT_REQUIREMENTS_API_CONTRACTS.md) |
| 15 | Expansão do BFF | Bloqueado | Inventário das rotas foi revisado. A lista fechada só pode incorporar recuperação após definição da ação e de seu escopo. As demais rotas seguem os métodos explícitos da minuta. |
| 16 | Fronteiras de confiança | Satisfatório com ressalvas não impeditivas | Sessão, origem, CSRF, atestação e SSR limitado a `GET /auth/me` preservados no desenho. A fronteira operacional depende das pendências existentes. |
| 17 | Inventário de interfaces | Satisfatório com ressalvas não impeditivas | Composição das superfícies no Design System existente. Qualquer acesso ou interface de recuperação depende do procedimento explícito. [Interfaces](PROJECT_REQUIREMENTS_UI_INVENTORY.md) |
| 18 | Estratégia de testes | Satisfatório | Plano com 122 regressões preservadas, casos novos por risco, PostgreSQL descartável, isolamento e massa sintética. [Plano de testes](PROJECT_REQUIREMENTS_TEST_PLAN.md) |
| 19 | Critérios de aceite | Satisfatório | Três oficiais e 25 complementares aprovados para verificação. CASE, EXEC, arquivos e exportações preservam as dependências de provas futuras. [Critérios](PROJECT_REQUIREMENTS_ACCEPTANCE_CRITERIA.md) |
| 20 | Dependências da Etapa 03 | Satisfatório com ressalvas não impeditivas | Reexecutados 23 testes unitários/de integração e verificadas 13 respostas HTTP com três pós-condições no recorte L02/L07 pertinente. Permanece a cobertura ampla dessas tarefas e as trilhas L05/L06. A verificação das guardas conjuntas depende da implementação contextual. [Resultados](TEST_RESULTS.md) |
| 21 | Riscos e pendências operacionais | Satisfatório com ressalvas não impeditivas para a revisão documental | PEN-001 a PEN-005, HOM-01 a HOM-14, CA-FUND-022, CA-DS-05 e os seis critérios parciais de identidade mantidos. Riscos operacionais não são aceitos por este gate. [Homologação](OPERATIONAL_HOMOLOGATION_BACKLOG.md) |

### Deliberações específicas para liberar os lotes

| ID | Decisão ainda necessária | Proposta para decisão humana |
|---|---|---|
| GATE-PRJ-01 | Emissor, executor, prova, escopo e destinatário da recuperação excepcional | O responsável pelo produto autoriza expressamente uma recuperação para um projeto, uma conta ADM efetiva nominada e um gestor elegível. A autorização registrada tem validade limitada e uso único. A operação dedicada recompõe somente a gestão de projeto arquivado, sem leitura de conteúdo, mutações de negócio ou reativação. A reativação ordinária vem depois, com vínculo e autorização normal. Toda tentativa pertinente fica auditável. |
| GATE-PRJ-02 | Tratamento do responsável principal ao encerrar vínculo ou reativar com responsável desativado | Exigir responsável ativo com vínculo vigente durante o estado ativo. Bloquear encerramento de seu vínculo sem transferência. Se o responsável estiver desativado ou desvinculado no momento da reativação, admitir transferência na mesma transação somente para ator com autorização efetiva de reativar e de transferir. O sucessor deve estar ativo e vinculado. |
| GATE-PRJ-03 | Atribuições granulares sem mapeamento no anexo | Vincular leitura de módulos à consulta autorizada de projeto. Reservar designação de gestores a gestor efetivo com capacidade expressa e sem autoatribuição. Seletores expõem somente opções elegíveis para a operação que os abriu. Reservar restrições globais de projeto a ADM efetivo com capacidade global específica. A lista contextual delegável proposta cobre leitura e criação/edição ordinária de módulos e requisitos, desde que o delegador detenha a ação e autoridade expressa sobre ela. Recuperação, gestão de autoridade e transferência ficam fora dessa lista. |
| GATE-PRJ-04 | Omissão de prioridade de requisito | Exigir escolha explícita entre os quatro valores aprovados, sem valor padrão. Alternativa para deliberação: aplicar Média quando o campo for omitido. |

Essa deliberação não reabre perfis já aprovados, o predicado de gestor, nem as 56 decisões. TASK-PRJ-00 permanece com revisão documentada e gate bloqueado. TASK-PRJ-01 permanece sem execução funcional. Após deliberação, registrar o reteste do gate, comprovar as dependências aplicáveis e avançar conforme a autorização condicionada vigente.

## Reteste após a aprovação complementar

**Data:** 04/12/2026. **Veredicto: bloqueado em um ponto residual de GATE-PRJ-03.** As quatro deliberações humanas foram registradas. A recuperação tem desenho de comprovação verificável em ambiente local. A etapa ainda carece da fonte autorizada para conceder, revogar e provisionar as capacidades expressas de designação de gestor, de delegação por ação e de administração de restrições globais de projeto. A decisão sobre a fonte não foi fornecida por GATE-PRJ-03. [Regras complementares](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md#aprovação-complementar--reteste-do-gate-inicial)

### Evidência e limite da recuperação

O responsável pelo produto é o emissor já aprovado. A prova Ed25519 assinada fora da aplicação é a escolha técnica do gate. A chave pública precisa estar explicitamente vinculada à autoridade e ao ambiente. A chave privada não é provisionada no runtime. O sistema fecha sem configuração confiável. Prazo finito vem do artefato, escolhido pelo emissor. A decisão não criou identidade real, parâmetro operacional ou fallback por ADM. Em ensaio isolado, oito casos sintéticos comprovaram assinatura, falha sem chave ou com chave divergente, audiência e finalidade erradas, executor divergente, expiração e alteração de destinatário. Consumo auditado e atomicidade ainda precisam de PostgreSQL e HTTP no lote. [Node.js Crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html#cryptoverifyalgorithm-data-key-signature-callback)

Em schema temporário com o modelo adicional e as relações inversas, `prisma validate` passou com 24 modelos (13 vigentes e 11 candidatos). `prisma migrate diff --from-empty --to-schema … --script` gerou 24 tabelas, três FKs para o registro de consumo e default `MEDIA`. A DDL da Etapa 04 permaneceu sem aplicação. As evidências anteriores de 23 testes, 13 verificações HTTP e três pós-condições da Etapa 03 foram preservadas. Nenhuma dessas provas constitui reexecução integral dos 122 testes, aplicação da migration, equivalência de constraints ou validação de drift. [Resultados](TEST_RESULTS.md)

### Reavaliação dos 21 itens

| Nº | Área | Classificação | Evidência ou próxima condição |
|---|---|---|---|
| 01 | Modelo físico | Satisfatório com ressalvas não impeditivas | Consumo de recuperação exige uma tabela dedicada, sem workflow genérico. GATE-PRJ-02 e prioridade refletidos no modelo. |
| 02 | Schema Prisma | Satisfatório com ressalvas não impeditivas | 24 modelos válidos em arquivo temporário. FKs compostas do domínio permanecem no desenho para reconciliação com o DDL. |
| 03 | Migration | Sem evidência suficiente de execução | DDL gerado sem aplicação. Validar migração, equivalência de constraints e drift em PostgreSQL descartável no lote autorizado, conforme seção 7. |
| 04 | Integridade referencial | Satisfatório com ressalvas não impeditivas | FKs dedicadas ao consumo emitidas e relações de projeto preservadas. Teste de constraints e rollback no lote. |
| 05 | Unicidade | Satisfatório com ressalvas não impeditivas | PK de consumo única no desenho. Sem duplicação em paralelo exige prova real. |
| 06 | Hierarquia | Satisfatório | Leitura deriva da consulta contextual e regras de nível, arquivo e ordenação foram preservadas. |
| 07 | Concorrência | Satisfatório com ressalvas não impeditivas | Guarda global, projeto, relógio e consumo no mesmo commit. Transferência na reativação compartilha a transação. Prova de corrida futura. |
| 08 | Identificadores | Satisfatório | Sequências por projeto/tipo preservadas. UUID de autorização é distinto da série de módulos e requisitos. |
| 09 | Histórico | Satisfatório | Média apenas na criação omitida e alteração autorizada registrada. Trilha de recuperação técnica permanece fora do histórico funcional do requisito. |
| 10 | Arquivamento e reativação | Satisfatório com ressalvas não impeditivas | GATE-PRJ-01 e GATE-PRJ-02 conciliados. Recuperação preserva arquivo e regularização atômica da responsabilidade exige as duas ações. |
| 11 | Matriz granular | Bloqueado | GATE-PRJ-03 fixa o predicado de execução, mas não define quem concede e revoga os poderes especiais nem como eles são provisionados sem inferência por perfil ou vínculo. |
| 12 | Último gestor | Satisfatório | O predicado aprovado e a guarda final da recuperação foram mantidos. O poder de designação permanece condicionado ao item 11. |
| 13 | Último ADM | Satisfatório com ressalvas não impeditivas | Mantido predicado legado, incluindo 20 capacidades do catálogo de ADM. Aplicar guardas conjuntas na implementação. |
| 14 | Contratos REST | Bloqueado no provisionamento | Recuperação dedicada especificada. A operação de restrições globais tem contrato candidato, mas falta fonte aprovada da capacidade específica. Inventário revisado de 51 candidatas (49 anteriores e duas adicionais). |
| 15 | BFF | Satisfatório com ressalvas não impeditivas | Inclusão futura somente por método e caminho exatos. Sem extensão SSR. A operação bloqueada não entra na lista executável enquanto a política não for decidida. |
| 16 | Fronteiras de confiança | Satisfatório com ressalvas não impeditivas | Ed25519 com propósito/audiência e sessão ADM nominada tem prova sintética. Atribuições de GATE-PRJ-03 continuam sem bootstrap autorizado. |
| 17 | Interfaces | Satisfatório | Proposta para Média inicial, associação expressa do responsável, transferência e envio restrito do artefato. |
| 18 | Estratégia de testes | Satisfatório | Acrescentados cenários de consumo, revogação/autoridade e prioridade. Rerun dos 122 históricos no lote, sem relaxamento. |
| 19 | Critérios de aceite | Satisfatório | Mesmos 28 critérios, com provas adicionais e dependências reais de CASE/EXEC preservadas. |
| 20 | Dependências da Etapa 03 | Satisfatório com ressalvas não impeditivas | Evidência local pertinente registrada no gate anterior. L05/L06 e demais pendências preservadas. Guarda conjunta ainda exige prova após integração contextual. |
| 21 | Riscos operacionais | Satisfatório com ressalvas não impeditivas | Nenhuma confiança operacional cadastrada. PEN-001 a PEN-005, HOM-01 a HOM-14, CA-FUND-022, CA-DS-05 e ressalvas anteriores seguem registradas. |

### Ponto único para deliberação

O motor em vigor concede poderes com base no catálogo fechado das seis funções e permissões individuais historicamente limitadas. A recuperação passou a ter fonte aprovada para sua prova porque GATE-PRJ-01 identifica expressamente o responsável pelo produto. Essa autorização se limita a um projeto arquivado, um executor, um destinatário e uma recuperação. Nenhuma regra equivalente define a concessão nominal para os seguintes poderes de GATE-PRJ-03:

- Designar ou retirar a designação de gestores em um projeto.
- Delegar uma determinada ação a partir da capacidade efetiva já existente.
- Aplicar ou remover restrições globais de projeto por ADM efetivo.

Atribuir esses poderes a toda conta ADM, ao criador ou a qualquer gestor mudaria a política já aprovada. Mantê-los sem emissor autorizado impediria designação ordinária, delegação e administração de restrições quando necessárias.

**Proposta para decisão humana:** o responsável pelo produto provisiona e revoga concessões nominadas, por registro assinado e auditável, limitado às três autoridades. Designação e delegação ficam vinculadas ao projeto, e a delegação também à ação. A restrição global é concedida nominalmente apenas a ADM efetivo. Usar finalidade de assinatura distinta da recuperação e sem cadastro de concessões pelo próprio beneficiário. O registro prova autorização expressa, preservando como pré-condições todos os papéis, capacidades, vínculos e negações existentes. Nenhum módulo de aprovações genérico integra a proposta.

TASK-PRJ-00 permanece bloqueada por essa única deliberação. TASK-PRJ-01 e os lotes funcionais não foram iniciados. O parecer de bloqueio anterior permanece acima como evidência histórica.

## Reteste do gate revisado para RBAC — 04/12/2026

**Parecer de retomada:** satisfatório para implementar o recorte simplificado e comprovar as verificações que dependem de código. A política aprovada resolve explicitamente o alcance de ADM, a exigência de vínculo dos demais perfis, múltiplos papéis, recuperação e proteção do responsável principal. O bloqueio histórico de autorizações especiais foi substituído por mudança de escopo.

| Item | Resultado da revisão |
|---|---|
| Matriz e fronteira | Consistentes para implementação. Next mantém BFF de mesma origem, NestJS revalida sessão, conta ativa, escopo, regra de ação e arquivo. Esperado 404 fora do alcance e 403 sobre recurso visível. |
| Compatibilidade da Etapa 03 | Motor de identidade, convite delegado, 202, DENY global e guarda do último ADM mantidos. A desativação em projeto ativo acrescenta a guarda de responsável, dentro da transação. |
| Modelo | Candidato de nove entidades, identificação e histórico do domínio preservados. As quatro estruturas de exceções saem do modelo ativo. |
| Migration | O SQL 00200 estava não versionado. O agente responsável confirmou que havia executado apenas schema validate, generate e diff sem aplicação. A prévia foi iniciada com a base da identidade. Nenhuma aplicação persistente ou compartilhada foi identificada no recorte autorizado. Preservar a versão anterior como evidência e validar a consolidação exclusivamente em nova base descartável. |
| Contratos e interfaces | Manter operações de domínio, retirar quatro ações de exceção da referência de 51 candidatas, conservar recuperação como ação administrativa revisada e auditar expansão do BFF. A contagem final será reconciliada com OpenAPI. |
| Dependências e critérios | As verificações pertinentes de identidade registradas no gate anterior são evidência de entrada. A regressão da baseline e a prova contextual são saídas do lote, assim como equivalência de constraints, drift e os 28 critérios. |
| Risco residual | Alcance ADM transversal e perfis iguais em todos os vínculos foram autorizados. Preservar histórico e auditar transições críticas. HOM e PEN continuam abertos. |

O rascunho anterior de Projetos e Requisitos foi inspecionado com AppModule ainda sem registro. Serviços e DTOs de domínio, árvore, requisitos, histórico e componentes de formulário são reaproveitáveis com adaptação de contrato. O motor contextual e o controlador de gestão serão substituídos no que depende de poderes especiais. O SQL anterior e as decisões de provas assinadas permanecem como evidência histórica. [Proposta](PERMISSIONS_SIMPLIFICATION_PROPOSAL.md)
