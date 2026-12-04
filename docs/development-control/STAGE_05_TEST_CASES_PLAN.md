# Etapa 05 — Proposta de planejamento de Cenários de Teste

**Data:** 04/12/2026. **Estado:** núcleo 05.1 entregue no recorte local, aguardando aceite humano. O plano abaixo preserva a proposta inicial. A consolidação vigente está ao final.

## Escopo proposto

Priorizar CASE: cadastro, consulta, edição, aprovação e arquivamento de cenários tradicionais e BDD. Incluir passos ordenáveis, vínculo opcional com módulo conforme decisão, relação bidirecional com requisitos e consulta de rastreabilidade sem dados fictícios. Propor uso das telas existentes de projeto como entrada.

O plano global posiciona CASE, LIB, DATA e PLAN na sequência do MVP 1.0 sem delimitar exatamente a Etapa 05. Recomenda-se entregar primeiro o núcleo CASE e manter biblioteca, duplicação entre projetos, suítes e gestão centralizada de massas em lotes posteriores, sujeitos à decisão de escopo. PLAN, EXEC, importação/exportação, evidências e automação de execução ficam fora deste recorte proposto.

A referência funcional é [RN-CASE-01 e CA-CASE-01](../02-business/modules/CASE.md). As regras de [LIB](../02-business/modules/LIB.md), [DATA](../02-business/modules/DATA.md), [PLAN](../02-business/modules/PLAN.md) e [EXEC](../02-business/modules/EXEC.md) orientam as fronteiras.

## Situação atual e impacto

| Área | Situação observada | Mudança proposta após aprovação |
| --- | --- | --- |
| PRJ e REQ | Projeto, módulos, requisitos, histórico, árvore e matriz já existem. A matriz retorna `NOT_AVAILABLE` e conta requisitos ativos sob os filtros aplicáveis. | Reutilizar IDs e fronteiras existentes. Suportar relação real nos dois sentidos. Evoluir contrato e página da matriz apenas após ratificar a regra de cobertura. |
| Autorização | O motor central possui capacidades de PRJ/REQ, e a política de alcance global do ADM foi aprovada para esse recorte. A regra base de autoria CASE atribui criação e edição a LQA e QA. | Propor capacidades CASE específicas no NestJS, com negação por padrão e verificação de escopo em listas, itens e relações. Ratificar leitura, aprovação, arquivo e alcance do ADM em CASE. |
| Persistência | A proposta arquitetural prevê caso com passos e vínculos N:M. O schema atual contém a base PRJ/REQ e nenhum modelo CASE. | Adicionar cenário, passos e junção cenário–requisito com integridade de projeto. Validar desenho de complexidade, revisões, regras de arquivamento e alocação do código estável transacional. |
| Web e contratos | BFF com lista fechada, clientes gerados e componentes do Design System dentro de apps/web. | Reutilizar padrões de lista, formulários, paginação, erros e teclado. Acrescentar somente métodos e caminhos aprovados. |
| Auditoria | Registro existente inclui ator, ação, alvo e correlação. | Auditar aprovação, estado, etapas e vínculos conforme catálogo revisado. Vincular auditoria de sucesso à transação da mutação. |

[Autorização vigente](../../apps/api/src/projects/project-authorization.service.ts) · [Matriz atual](../../apps/api/src/requirements/requirements.service.ts) · [Modelo lógico](../04-architecture/DATABASE.md)

## Desenho candidato

- **Dados.** Cenário com UUID interno, código visual imutável, projeto, módulo conforme regra, título, descrição, classificação, prioridade, pré-condições, responsável, complexidade, estado, autoria, datas e revisão. Modelar passos com posições determinísticas e IDs estáveis. O formato tradicional registra ação e resultado esperado. A representação BDD e as regras de alternância entre formatos requerem aprovação.
- **Relação REQ ↔ CASE.** Usar uma junção única por par e restrições compostas que garantam o mesmo projeto nas duas pontas. Considerar índice para leitura em cada direção. Distinguir vínculos históricos de vínculos elegíveis para contagem conforme política a aprovar.
- **Contrato REST e BFF.** Propor operações contextualizadas por projeto para criação, consulta, edição, arquivamento, transições, ordenação de passos e vinculação de requisitos. Usar paginação no servidor, validação de IDs, revisão esperada nas mutações relevantes, 404 fora do escopo, 403 para ação proibida em recurso visível e 409 para conflito de concorrência ou estado. Caminhos, campos e respostas ficam sujeitos à revisão do contrato.
- **Cobertura.** Separar cobertura de requisitos, cuja fórmula usa cenários vinculados, de cobertura validada, que depende de resultados de execução. Só expor cobertura calculada após comprovar elegibilidade e cardinalidade reais. Rever denominador zero e filtros antes de mudar o contrato. [Métricas](../02-business/METRICS.md)
- **EXEC.** Preservar uma fronteira que permita ao módulo EXEC capturar os passos, resultados esperados e complexidade na futura criação da execução. A captura imutável e a guarda de execução de cenário ou projeto arquivado serão comprovadas com EXEC real.

## Decisões para aprovação

| Tema | Proposta ou questão pendente |
| --- | --- |
| Recorte | Aprovar CASE primeiro e definir se LIB e DATA terão lotes próprios. Se DATA for posterior, decidir como o formulário trata a futura referência a massas. |
| Ciclo de vida | Definir taxonomia, estados e transições, campos obrigatórios, quando se pode editar um cenário aprovado, política de reativação e responsáveis elegíveis. Preservar a regra que permite ao próprio QA aprovar. |
| Autorização | Ratificar leitura e mutações por perfil, vínculo e estado, inclusive ADM global, quem pode aprovar e arquivar, e a união de perfis nos casos QA + DEV. A proibição de autoria por Dev isolado, prevista em CA-CASE-01, continua aplicável. |
| Modelo editorial | Definir granularidade do BDD, troca de formato, validação e tamanho dos campos, ordenação sob concorrência, classificação, prioridade e quem administra a escala de complexidade. |
| Rastreabilidade | Decidir vínculo ou desvínculo com recursos arquivados, casos/módulos elegíveis para a contagem, apresentação para denominador zero e compatibilidade da evolução do OpenAPI. |

## Lotes propostos após autorização

| Ordem | Entrega | Evidência esperada |
| --- | --- | --- |
| 1 | Fechar decisões, matriz de permissões e contrato candidato | Critérios explícitos, modelo físico revisado e dependências mapeadas antes de abrir o lote de código. |
| 2 | Persistência, CASE e controles do backend | Aplicação limpa e upgrade em PostgreSQL descartável, FKs e unicidade, autorização de leitura/escrita, transições, revisionamento e trilha. |
| 3 | Vínculos com requisitos, contrato e BFF | Cardinalidade real, consulta nos dois sentidos, paginação, ausência de acesso cruzado, tipos gerados consistentes. |
| 4 | Interfaces CASE e matriz | Cadastro tradicional e BDD, ordenação por teclado, aprovação, arquivo, retorno de navegação e estados vazios, erro e carregamento. |
| 5 | Verificação e revisão para aceite | Validação individual, revisão defensiva, riscos e evidências registradas, suíte histórica e quality gates de encerramento. |

## Testes e rastreabilidade

| Referência | Verificação planejada | Fronteira |
| --- | --- | --- |
| RN-CASE-01 / CA-CASE-01 | QA autorizado cria, edita e reordena. Dev isolado recebe negação. Cobrir formatos, revisão, estado e auditoria por unidade, HTTP, PostgreSQL e E2E seletivo. | Snapshot imutável e bloqueio de execução de arquivados dependem de EXEC. |
| CA-REQ-01 | Requisito ligado a vários cenários, cenário ligado a vários requisitos, consulta em ambas as direções, separação por projeto e contagem coerente com arquivo e filtros. | Evidência somente após integração real. |
| CA-ACL-01 | Validar vínculo, mudança de vigência, listas, cursores, IDs relacionados e 403/404 de CASE. | Arquivos, exportação e EXEC permanecem em seus módulos. |
| CA-PRJ-01 | Permitir leitura histórica e impedir mutações ordinárias de CASE sobre projeto arquivado. | Bloqueio de novas execuções depende de EXEC. |

Aplicar Nível 2 a funcionalidades delimitadas e Nível 3 a autorização, migrations, concorrência e contrato da matriz. Rodar a suíte completa e os quality gates no Nível 4. A baseline registrada de 148 casos (122 históricos e 26 da Etapa 04) serve para reconciliação no gate. Em caso de ampliação do impacto, aumentar seletivamente a cobertura. [Estratégia](../05-quality/TEST_STRATEGY.md#níveis-de-validação) · [Resultados históricos](PROJECT_REQUIREMENTS_TEST_REPORT.md)

## Riscos, pendências e gate de implementação

- **Acesso cruzado pela junção ou paginação.** Verificar o projeto no backend e no banco, inclusive na consulta reversa.
- **Ordem de passos e dados obsoletos.** Exigir controle de revisão e transação e ensaiar edições concorrentes.
- **Métrica ambígua.** Fixar conjunto elegível e denominador antes de alterar a apresentação de N/D. Validar latência de consultas comuns no cenário de referência de 20 usuários.
- **Dependências mantidas.** PEN-001 a PEN-005, HOM-01 a HOM-14, CA-FUND-022, CA-DS-05 e seu roteiro assistivo, ressalvas da Etapa 03 e os 19 critérios parciais da Etapa 04 seguem registrados nos controles existentes.

O gate de implementação exige aprovação humana deste recorte e das decisões que determinam comportamento, revisão das fronteiras e autorização específica. Ausência de evidência de implementação mantém os critérios no estado anterior.

## Consolidação autorizada — Etapa 05.1

A autorização de 04/12/2026 confirma CASE e exclui LIB, DATA, PLAN, EXEC, suítes, importação/exportação e automação. Massa textual opcional pertence ao cenário. A execução e seus snapshots permanecem futuras. Título, descrição e classificação são obrigatórios. Média e complexidade 1 são os padrões de cadastro. O editor admite passos incompletos em Rascunho. IDs e códigos são estáveis, e a ordem é persistida em revisão do cenário.

Os três estados são Rascunho, Aprovado e Arquivado. Alterações efetivas de conteúdo, passos ou vínculos invalidam a aprovação para permitir revisão da cobertura. A troca de formato exige confirmação e preserva o conteúdo anterior no histórico. A reativação retorna a Rascunho. O perfil QA pode aprovar seu próprio cenário. A validação BDD verifica estrutura Dado/Quando/Então e complementos E/Mas, sem interpretar a linguagem.

O alcance global do ADM e o vínculo atual dos outros perfis usam o motor existente. ADM, LQA e QA gerem cenários e vínculos; LD, DEV e VIS consultam. Para preservar o isolamento, a configuração usa catálogos por projeto. ADM e LQA administram os catálogos no respectivo escopo. Código de classificação e valor de complexidade são estáveis e a configuração usa desativação lógica. Cenários preservam rótulo e valor históricos.

CA-REQ-01 usa requisitos ativos e vínculo vigente a pelo menos um cenário aprovado, contando cada requisito uma única vez sob os filtros do escopo. Denominador vazio e cobertura validada exibem N/D. Vínculos antigos permanecem consultáveis. A cobertura validada e as guardas de execução ficam para EXEC.

A leitura do motor de autorização, Prisma, BFF e matriz de requisitos não revelou dependência impeditiva antes da implementação. Lotes de banco/autorização/matriz usam validações de Nível 3. O encerramento completo da etapa mantém o gate de Nível 4 e a baseline de 148. O aceite desta fatia não encerra dependências futuras nem revisa as 19 classificações da Etapa 04.

## Entrega local do lote 05.1

| Superfície | Entrega |
| --- | --- |
| Persistência | Migration aditiva `20261204000300_test_cases`. Seis modelos: `TestCase`, `TestCaseStep`, `TestCaseHistory`, `TestCaseRequirement`, `CaseClassification` e `CaseComplexity`. A sequência usa `ProjectSequence` com o novo tipo CASE. A junção usa FKs de projeto e unicidade de vínculo vigente, com encerramento lógico. |
| Operações | 15 novas operações REST: lista e cadastro; detalhe e edição; aprovação, arquivamento e reativação; histórico; consultas bidirecionais e mudança de vínculo; opções de responsáveis; consulta e atualização dos catálogos. A operação existente de matriz foi evoluída. |
| Interface | Projeto → Cenários, com lista paginada, filtros e retorno à pesquisa, cadastro e edição nos dois formatos, confirmação de troca, passos ordenáveis por teclado, histórico, transições, vínculos, configurações e consulta a CASE na tela de requisito. A matriz apresenta cobertura de requisitos e cobertura validada em campos separados. |
| Segurança | Matriz central no NestJS, checagem de vínculo vigente e escopo antes de ler dados relacionados, escrita com sessão/CSRF e allowlist, validação otimista e trilha transacional. A resolução do cenário precede a negação de ação e a guarda de estado para distinguir 404, 403 e 409. |

A auditoria de transições e o histórico dos cenários preservam a correlação com o ator. A revisão identificou prioridade incorreta de 409 sobre 403 para mutações proibidas em projeto arquivado e tamanho insuficiente em links isolados de CASE. Os dois defeitos foram corrigidos e retestados. O teste de navegador concluiu os fluxos e o axe em claro e escuro a 390 px. A verificação assistiva real continua pendente.

**Parecer técnico local:** favorável ao aceite humano do lote. A funcionalidade já verificada de CA-CASE-01 compreende autoria, ordenação, RBAC e ciclo de vida; o critério permanece parcial até EXEC comprovar snapshot e guardas de execução. CA-REQ-01, CA-ACL-01 e CA-PRJ-01 recebem evidências do recorte CASE e conservam as classificações da Etapa 04. As metas de 20 usuários e P95 de 500 ms permanecem vigentes para homologação. [Resultados](TEST_RESULTS.md#etapa-051--case) · [Contrato OpenAPI](../../packages/contracts/openapi.json) · [Migration](../../apps/api/prisma/migrations/20261204000300_test_cases/migration.sql)
