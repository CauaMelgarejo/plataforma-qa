# Etapa 05 — Proposta de planejamento de Cenários de Teste

**Estado:** lote 05.2 implementado no recorte Definir e aguardando aceite humano. O plano inicial, a consolidação autorizada e a entrega local de CASE permanecem como histórico. A proposta de reorganização e a autorização do lote estão ao final. [Resultados](TEST_RESULTS.md#central-de-testes--lote-052)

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

## Central de Testes integrada — proposta

O Azure Test Plans orienta a organização por planos e suítes estáticas, o reaproveitamento de cenários por referência e o registro de bugs durante a execução. A Central reúne os fluxos no mesmo espaço da Plataforma QA e usa as regras locais de resultado, rastreabilidade e autorização. [Navegação do Azure Test Plans](https://learn.microsoft.com/en-us/azure/devops/test/navigate-test-plans?view=azure-devops) · [Conceitos](https://learn.microsoft.com/en-us/azure/devops/test/test-objects-overview?view=azure-devops) · [Execução manual](https://learn.microsoft.com/en-us/azure/devops/test/run-manual-tests?view=azure-devops)

### Roadmap proposto

| Recorte | Entrega e dependência |
| --- | --- |
| 05.2 · Organização | PLAN e LIB no mesmo espaço. Projeto, plano, árvore estática e associação de CASE por referência. Biblioteca no contexto do projeto e edição pelo CASE existente. |
| 05.3 · Execução | EXEC e TIME integrados ao plano e à fila de ciclo, com execução avulsa preservada. Resultados por tentativa, snapshot, salvamento e cronômetro. Reutilizar a massa textual de CASE. Entregar DATA reutilizável em incremento do MVP 1.0 após aprovar política de dados e versionamento. |
| 05.4 · Evidências, bugs e retestes | EVID, BUG e RET integrados ao Runner. Liberação de upload condicionada ao gate de arquivos. Completar o fluxo do planejamento ao reteste antes do aceite integrado do MVP 1.0. |
| Backlog | Suítes dinâmicas, automação, matrizes de ambiente/configuração, edição em lote e cópia entre projetos ficam para revisão de prioridade. A cópia independente com origem prevista em LIB permanece no backlog. |

### Interface e reaproveitamento

Sidebar global → **Central de Testes**. No topo da Central, seletores de projeto e plano e acesso à biblioteca. À esquerda, árvore de suítes recolhível. À direita, abas **Definir**, **Executar** e **Resultados**. A tela mantém projeto, plano, suíte, aba e filtros ao voltar do detalhe. Em telas estreitas, a árvore abre em painel lateral. Usar a identidade verde-petróleo, os dois temas e os componentes existentes de navegação, formulários, listas e feedback. Operações de árvore e anexos têm equivalentes por teclado, foco recuperável e estados anunciados.

| Área | Conteúdo e ação principal |
| --- | --- |
| Definir | Lista de cenários da suíte com pesquisa por código ou título, filtros e menu contextual. Associar cenários existentes ou abrir o editor CASE. Retirar o vínculo da suíte preserva o cenário e a relação com requisitos. |
| Executar | Fila por suíte e ciclo, com filtro de responsável e situação, além de entrada para execução avulsa. Runner integrado com passos, controles de tempo e painel de evidências e defeitos. |
| Resultados | Último resultado válido no contexto, histórico de tentativas e acesso ao detalhe, evidências, defeitos e retestes. Mostrar tentativa e situação separadamente. |

Reutilizar `TestCase`, `TestCaseStep`, o histórico, os catálogos e o vínculo `TestCaseRequirement`, bem como o BFF, contratos tipados e auditoria existentes. QA realiza operações de gestão e execução autorizadas. Visualizador consulta planejamento, progresso e resultados autorizados. O backend valida o perfil vigente e a integridade por projeto. Vínculos organizacionais não mudam o acesso funcional. [Permissões vigentes](../02-business/PERMISSIONS.md)

### Modelo candidato e fluxo

| Área | Entidades e vínculo propostos |
| --- | --- |
| Organização | `TestPlan` pertence ao projeto. `TestSuite` pertence ao plano e pode apontar para suíte pai do mesmo plano. `TestSuiteCase` referencia CASE com posição e unicidade do vínculo ativo dentro da suíte. O mesmo cenário pode aparecer em várias suítes e planos do mesmo projeto. |
| Distribuição | `TestCycle` pertence ao plano. `TestCycleCase` e `TestAssignment` registram escopo e responsável. Proposta de um item por cenário e ciclo, mesmo quando aparece em duas suítes. A suíte de origem contextualiza a tentativa. A execução avulsa tem ciclo nulo e fica fora dos indicadores do ciclo. |
| Execução | `TestExecution`, `ExecutionSnapshot`, `TestStepExecution`, `ExecutionTimeEntry` e histórico associam cenário, contexto, resultados, intervalos ativos e autoria. A tentativa anterior pode ser referenciada sem alteração do registro original. |
| Evidências e defeitos | `Evidence` e vínculos ao passo da execução, à tentativa e ao bug. `Bug`, vínculos de execução e histórico conectam defeitos a CASE e REQ pelos IDs existentes. `RetestTask` vincula o evento de correção à nova tentativa. |

1. QA seleciona um cenário elegível na fila ou inicia uma execução avulsa. O servidor captura, na criação, a revisão do cenário, pré-condições, massa aplicável, passos, esperados, complexidade e referências de contexto. Alterações posteriores no cenário não modificam o snapshot. A elegibilidade respeita as guardas de CASE e de projeto.
2. O Runner exibe um passo por vez ou a lista ordenada, com esperado, obtido, resultado e observações. Autosave confirma a gravação pelo servidor e informa erro ou conflito entre abas. Próximo e anterior preservam o progresso salvo. Pausa e retomada gravam intervalos no servidor. Outro cronômetro ativo exige tratar o anterior. Preservam-se um cronômetro ativo por QA, ajustes justificados, transferência com autoria e indicador global.
3. Na finalização, o resultado obtido é obrigatório ao reprovar. Falha prevalece sobre bloqueio, pendência e aprovação. Finalizar após falha com passos restantes exige justificativa e preserva o estado de cada passo. Ausência de evidência gera aviso. Correções auditadas preservam o resultado original, e reteste cria outra tentativa. Encerrar ou reabrir ciclo segue as justificativas aprovadas. [Fluxos e estados](../02-business/WORKFLOWS.md) · [EXEC](../02-business/modules/EXEC.md) · [TIME](../02-business/modules/TIME.md) · [PLAN](../02-business/modules/PLAN.md)

### Evidências, bugs e retestes

O Runner oferece seleção de arquivo, Ctrl+V, arrastar e soltar e visualização protegida. O vínculo guarda autor, data, descrição e origem. Limites vigentes por arquivo são 20 MB para PNG/JPG/JPEG/WEBP, 50 MB para PDF, 250 MB para MP4 e até 25 MB para outros tipos expressamente autorizados. Logs e outros documentos dependem da lista aprovada. Antes de implementar upload, ratificar cotas agregadas, tipos e visualização, validação de tipo real, verificação de conteúdo, isolamento de arquivos pendentes, acesso, armazenamento e retenção. PEN-004 e PEN-005 permanecem abertos. Os 30 dias de backup não definem a retenção de evidências. [EVID](../02-business/modules/EVID.md) · [Segurança e armazenamento](../04-architecture/SECURITY_STORAGE.md)

Ao registrar um defeito, um painel no Runner preenche projeto, plano, suíte, ciclo, cenário, execução, passo, esperado, obtido, evidências e contexto disponível. QA pode complementar os campos previstos em BUG ou buscar e vincular um defeito existente. Propor confirmação explícita da escolha e idempotência para reenvios, sem fusão automática. Anexos já gravados são referenciados pelo mesmo ID. Na correção, gerar uma atividade por evento para o QA responsável. O reteste abre nova tentativa vinculada ao bug e à execução anterior quando houver. A confirmação resolve o bug e a falha reabre conforme as regras vigentes. [BUG](../02-business/modules/BUG.md) · [RET](../02-business/modules/RET.md)

### Decisões para aprovação

| Gate | Decisão |
| --- | --- |
| Organização | Confirmar lotes, estados de plano e suíte, limites de profundidade, movimentação e arquivo. Definir inclusão/retirada durante ciclo em execução, visibilidade de vínculos encerrados e fila de retestes. |
| Escopo e indicadores | Confirmar se cenário repetido em várias suítes compartilha o item no ciclo. Definir como atribuições simultâneas e filtros de suíte afetam resultados, coortes do último resultado válido, cenários obrigatórios por requisito e cobertura validada. Até comprovar essas regras, manter cobertura validada em N/D. |
| Runner e dados | Validar concorrência no autosave, inatividade, abandono, cancelamento, passos ignorados e exceções de override. Aprovar política DATA para classificação, materialização de massas reutilizáveis e exclusão de credenciais e dados sensíveis do snapshot. |
| Arquivos | Aprovar a política de upload acima, incluindo leitura de anexos por Visualizador, links privados, cotas, comportamento de logs, retenção e descarte. Manter os gates de infraestrutura nos registros oficiais. |
| Defeitos e retestes | Mapear a regra histórica de solicitação de cancelamento por Dev aos dois perfis vigentes, preservando solicitação e decisão auditadas. Definir responsável inicial e fallback, validação de bug sem cenário e situações excepcionais de transição. |

### Critérios impactados e validação

CA-LIB-01 e CA-PLAN-01 recebem a prova de que um cenário organiza-se em várias suítes e planos sem duplicação, com histórico de ciclo preservado. CA-CASE-01, CA-EXEC-01, CA-TIME-01 e CA-DATA-01 recebem evidência de snapshot, retomada, resultado e exclusividade do cronômetro, incluindo duas abas e avulsa isolada. CA-EVID-01, CA-BUG-01 e CA-RET-01 recebem a prova de acesso privado aos anexos e do fluxo falha → bug → reteste sem sobrescrita. CA-REQ-01, CA-ACL-01 e CA-PRJ-01 recebem evidências de rastreabilidade, consulta pelo Visualizador, negação de mutações e guardas de estado e escopo. CA-DS-05 mantém o roteiro assistivo obrigatório e HOM-12 permanece aberto.

Este recorte passou por conferência documental Nível 0. Os critérios históricos permanecem em suas classificações e as evidências anteriores continuam válidas no respectivo recorte. Após aprovação do planejamento integrado, revisar modelo físico, contratos e critérios de cada lote antes da implementação. Aplicar testes seletivos por impacto durante a entrega e um fluxo integrado no gate de homologação. **Aguardando aprovação da Central de Testes integrada.**

### Autorização do lote 05.2 — 08/12/2026

| Definição | Decisão autorizada |
| --- | --- |
| 1. Central | Um espaço na sidebar com projeto, plano, árvore recolhível e contexto persistente. Definir funcional. Executar e Resultados indisponíveis. |
| 2. Planos | Rascunho, Em andamento, Concluído e Arquivado. Concluído bloqueia mutações de escopo. Reabertura justificada e histórico das transições. |
| 3. Suítes | Suítes estáticas com organização manual, movimentação no mesmo plano, arquivo histórico, profundidade máxima de dez níveis e prevenção de ciclos. |
| 4. Biblioteca | Reaproveitar CASE, pesquisar, filtrar e selecionar vários cenários. Criar pelo editor existente e preservar autoria, histórico e referências a requisitos. |
| 5. Escopo planejado | Um item por cenário e ciclo. Suítes são associações. Adições e retiradas são auditadas. Proteção de itens executados e retirada justificada desse grupo dependem de EXEC real. |
| 6. Perfis | QA gerencia. Visualizador consulta. Reutilizar a autorização do NestJS e as garantias de escopo por projeto. |
| 7. Indicadores | Contagens reais de planos, suítes, itens e associações. Requisitos e fórmula vigente de CASE preservados. Cobertura validada em N/D. |
| 8. Execução futura | No 05.3, preservar snapshot, autosave, tempo com pausa/retomada e inatividade configurável, concorrência, resultados por passo e geral, cancelamento e ajustes justificados e avulsas fora do ciclo. |
| 9. Evidências e defeitos futuros | No 05.4, evidências privadas por execução e passo, bugs dentro do Runner, novas tentativas e validação manual de bugs sem cenário. Formalizar PEN-004 e PEN-005 antes dos uploads. |
| 10. Entrega | Reutilizar a arquitetura vigente, preservar a baseline reconciliada de 144 testes e executar verificações seletivas. Aceite humano separado do lote 05.3. |

### Cobertura validada no lote 05.3

Por decisão do responsável, todo cenário aprovado, planejado e vinculado ao requisito no ciclo é obrigatório. Um requisito ativo entra no numerador se tiver pelo menos um cenário elegível e se todos os seus cenários elegíveis tiverem último resultado válido Aprovado. As tentativas finalizadas do ciclo alimentam o cálculo. Avulsas e canceladas ficam fora do cálculo. O denominador compreende todos os requisitos ativos do projeto do plano, pois o ciclo vigente não possui recorte próprio de requisitos. O filtro da suíte reduz a fila, mantendo os indicadores no escopo do ciclo. Se o denominador for zero, mostrar N/D. Cobertura de requisitos continua medindo vínculos.

A revisão técnica delimitou um ciclo inicial criado com o plano. O modelo preserva a referência do ciclo para a futura gestão explícita. A revisão otimista no plano protege as mudanças de escopo e árvore, em conjunto com a transação existente do projeto. Arquivar suíte arquiva a subárvore em uma transação, conserva a leitura do conteúdo histórico e exclui essas associações das contagens correntes. Uma nova associação a cenário arquivado é bloqueada. Essas decisões técnicas mantêm os registros históricos e evitam duplicação de CASE.
