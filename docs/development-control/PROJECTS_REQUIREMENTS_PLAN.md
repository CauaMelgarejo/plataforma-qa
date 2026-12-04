# Etapa 04 — Projetos e Requisitos

**Data:** 04/12/2026. **Situação:** proposta para revisão. Análise e planejamento autorizados. O início de código, migrations, alteração de contrato executável e implementação funcional depende de aprovação específica.

## Escopo e ponto de partida

A etapa cobre RN-PRJ-01 e RN-REQ-01 no MVP 1.0, mais o recorte de RN-ACL-01 necessário para isolar dados por projeto. A baseline prevê projetos, vínculos de membros, árvore de módulos até dez níveis inicialmente, requisitos, regras de negócio, critérios de aceite, arquivamento com preservação histórica e rastreabilidade. As telas e os dados reais de cenário pertencem à etapa de CASE. A validação integral de CA-REQ-01 e CA-ACL-01 depende dos consumidores futuros. [Projetos](../02-business/modules/PRJ.md) · [Requisitos](../02-business/modules/REQ.md) · [Acesso](../02-business/modules/ACL.md)

Hoje, a autorização da Etapa 03 resolve permissões globais e `hasGlobalCapability` retorna falso para escopo de projeto. O schema implementado contém 13 entidades da identidade e administração, sem as entidades PRJ/REQ. O BFF Next encaminha rotas por lista fechada. A expansão proposta exige um avaliador de escopo de projeto, rotas autorizadas e dados novos, preservando o comportamento global. [Autorização atual](../../apps/api/src/administration/authorization.ts) · [Schema atual](../../apps/api/prisma/schema.prisma) · [Transporte atual](../../apps/web/src/lib/identity-transport.ts)

Planejamento, cenários, suítes, execuções, bugs, exportações, indicadores completos, consulta geral de auditoria e integrações futuras seguem seus recortes próprios. A matriz desta etapa oferece a estrutura e a consulta de requisitos. A origem da relação cenário–requisito e seu aceite de ponta a ponta entram quando CASE estiver disponível.

## Decisões para aprovação

| ID | Questão | Proposta para revisão | Efeito no escopo |
|---|---|---|---|
| D-PRJ-01 | Papel global, vínculo e capacidade de projeto | Exigir conta ativa, vínculo vigente e capacidade específica nas operações de projeto. Restrição explícita prevalece. Os seis perfis são elegíveis à leitura quando autorizados. Preferir autorização no motor central e nenhuma exceção implícita de ADM. Aprovar como o criador recebe o vínculo inicial e quem gerencia membros, inclusive a saída do último gestor. | Condiciona listagem, detalhe, atribuição, mutações e isolamento. |
| D-PRJ-02 | Permissões granulares | A baseline indica ADM/LQA para criação global e ADM/LQA/LD autorizados para arquivamento. Aprovar separadamente edição de projeto, gestão de membros, árvore, requisitos e seu histórico, inclusive o alcance de concessões e restrições por projeto. | Condiciona matriz de autorização e operações REST. |
| D-PRJ-03 | Identificação e campos | Fixar campos obrigatórios, normalização, unicidade e estabilidade de código visual. Propor UUID interno e sequência por projeto quando o recurso exigir código. Decidir se código/nome de módulo é único entre irmãos ou em todo o projeto. | Condiciona DTOs, constraints, filtros e migração. |
| D-PRJ-04 | Árvore e limite | Propor raiz contada no nível 1, sem mover módulos entre projetos e com nível inicial 10. Recusar redução abaixo da profundidade existente até reestruturação autorizada. A mudança verifica a altura da subárvore, e não apenas o nó movido. Definir como o limite é configurado e se módulo terá arquivamento próprio. | Condiciona árvore, configuração e concorrência. |
| D-PRJ-05 | Arquivamento de projeto | Propor transição explícita, consulta histórica autorizada e bloqueio das mutações do próprio projeto e de recursos filho. A regra para trabalho ativo e eventual reativação requer decisão. A etapa prova guardas nas operações disponíveis, enquanto Execução deve adotar e provar a guarda quando existir. | Condiciona arquivamento, estados e critérios de integração. |
| D-REQ-01 | Estrutura do requisito e histórico | Validar campos, tipos, relação opcional com módulo, regras e critérios como itens estruturados ou texto, obrigatoriedade, limites, estados e política de revisão. Propor histórico append-only de alterações relevantes com autor e data e proteção contra edição concorrente. | Condiciona schema, DTOs, interface e histórico. |
| D-REQ-02 | Vínculo e matriz | Validar obrigatoriedade dos vínculos, estados dos cenários considerados no denominador e apresentação sem base suficiente. Propor matriz por projeto com requisito ativo, arquivado e estado de cobertura explicável. Demonstrar relações bidirecionais e cobertura com cenário real quando CASE disponibilizar o contrato. | Condiciona CA-REQ-01 integral e futuros indicadores. |

A combinação Dev+QA em operações de cenário continua aberta para o gate de CASE. As operações de projeto e requisito precisam de uma atribuição explícita por ação nesta etapa. [Permissões oficiais](../02-business/PERMISSIONS.md) · [Dicionário de indicadores](../02-business/METRICS.md)

## Arquitetura candidata

- **Backend e acesso.** Módulos NestJS de projetos e requisitos, com serviço de políticas central usando sessão, vínculo vigente, destino real consultado no banco e escopo da ação. Listagens, busca, paginação, árvore e histórico filtram na origem. O `projectId` informado pelo cliente é parâmetro a validar. Tratamento de destino fora do escopo deve evitar revelar sua existência, com política 403/404 documentada antes do contrato. BFF mantém lista explícita e a fronteira atual de sessão, origem e CSRF.
- **Modelo candidato.** `Project`, `ProjectMember`, `ProjectModule`, `Requirement` e `RequirementHistory`. `ProjectPermission` ou outra relação explícita por contexto depende da matriz aprovada. Referenciar usuários existentes, manter datas e autoria, impedir duplicidade de vínculo ativo e usar chaves que garantam que módulo e requisito pertençam ao mesmo projeto. Preservar referências após arquivamento. `TestCaseRequirement` é contrato futuro com CASE, sujeito a PK/FK de ambos os domínios.
- **Escrita e concorrência.** Na alteração de árvore, verificar ancestralidade, subárvore, profundidade e projeto dentro de uma transação. Propor serialização por projeto para mudanças concorrentes de hierarquia e para disputas entre escrita e arquivamento. Revisão otimista em edição de requisito e escrita atômica do histórico. Chamadas repetidas de arquivamento precisam de semântica documentada e sem duplicação de efeitos.
- **Auditoria.** Definir catálogo mínimo de eventos de criação, atualização, arquivamento, mudança de árvore e gestão de vínculos/permissões pertinente ao recorte, com ator, recurso, resultado e correlação. História de requisitos representa a evolução do domínio e segue separada da trilha técnica. A consulta geral de auditoria pertence a AUD.
- **Interface.** Lista e detalhe de projetos, contexto do projeto, árvore, membros, lista/detalhe de requisitos e matriz. Reusar shell, navegação de projeto, formulário, diálogo, tabela, paginação, tema verde-petróleo e tokens em `apps/web`. Mapear vazio, erro, sem acesso, conflito, carregamento e consulta histórica. Compor a árvore com os componentes disponíveis e validar teclado/foco. Qualquer componente especializado exige justificativa no escopo proposto. [Design System](DESIGN_SYSTEM_COMPONENT_STATUS.md)

## Operações REST candidatas

Todas sob `/api/v1`. JSON tipado, paginação estável quando aplicável, DTOs fechados, erros em PT-BR e conferência OpenAPI antes de gerar tipos. A matriz de capacidades e os exemplos de status/corpos serão revisados no gate de contrato.

| Família | Operações candidatas | Regras a validar |
|---|---|---|
| Projetos | Listar/criar em `/projects`. Consultar/editar `/projects/{projectId}`. Arquivar por ação explícita. | Lista já filtrada, criação conforme capacidade global aprovada, arquivados consultáveis conforme vínculo e proibição de alterações. |
| Membros | Listar em `/projects/{projectId}/members`, adicionar e encerrar vínculo por identificador autorizado. | Escopo, concorrência, duplicidade, último gestor e evidência histórica. |
| Módulos | Listar/criar em `/projects/{projectId}/modules`, consultar/editar e mover módulo por operação explícita. | Pai e destino do mesmo projeto, ausência de ciclo e validação da subárvore, inclusive no limite. |
| Requisitos | Listar/criar em `/projects/{projectId}/requirements`, consultar/editar/arquivar e ler histórico do requisito. | Projeto e módulo coerentes, revisão concorrente, preservação de autoria e histórico, filtros consistentes. |
| Matriz | Consultar em `/projects/{projectId}/requirements/matrix`. | Filtros e autorização equivalentes à listagem. Exposição de cobertura depende de fonte habilitada. Definir a rota final sem confundir `matrix` com UUID. |

## Aceite, testes e evidência prevista

| Identificador oficial | Critério aplicado | Testes previstos e evidência | Limite de aceite nesta etapa |
|---|---|---|---|
| CA-PRJ-01 | Sem ciclos ou profundidade superior ao limite. Projeto arquivado aceita consulta histórica e bloqueia alterações e novas execuções. | Unidade de árvore com limite, movimento e ciclo. PostgreSQL para mudanças simultâneas, FK por projeto e arquivamento versus escrita. HTTP para histórico autorizado e mutações bloqueadas. Playwright para navegação, árvore e confirmação. | Bloqueio de novas execuções segue como integração obrigatória quando EXEC existir. |
| CA-REQ-01 | Vínculos visíveis nos dois sentidos e arquivamento preserva histórico e exclui o requisito do denominador ativo. | PostgreSQL para histórico, conflitos e arquivo. HTTP/E2E para filtros de ativos e arquivados, e matriz. Integração futura CASE para vínculo em ambos os sentidos, preservação após arquivo e denominador com dados reais. | A parte bidirecional depende de CASE. Registrar a evidência parcial sem validar cenário por substituto fictício de runtime. |
| CA-ACL-01 | Usuário sem autorização não consulta nem exporta dados ou arquivos. Dev isolado não cria/executa cenários. Restrição explícita prevalece. | Unidade para precedência. HTTP com dois projetos e perfis distintos, lista, detalhe, árvore, membros, histórico, filtros e mutações. Testar vínculo removido, restrição explícita e ator desativado. | Provar as operações implementadas em PRJ/REQ. Exportação, arquivos e criação/execução de cenários dependem das próprias etapas. |

Regressões planejadas: reexecutar os 122 testes locais registrados, lint, formatação, tipos, builds, OpenAPI, validação e aplicação da migration em PostgreSQL descartável e novos testes da etapa. Exercitar ambos os temas, teclado e viewport estreito, com evidência assistiva distinguida de verificações automatizadas. Medir consultas representativas, com meta oficial P95 até 500 ms e 20 usuários, após aprovação da massa de teste. [Estratégia](../05-quality/TEST_STRATEGY.md) · [Arquitetura](../04-architecture/ARCHITECTURE.md)

## Sequência e gates propostos

| Tarefa | Trabalho futuro | Dependência | Evidência para a próxima decisão |
|---|---|---|---|
| TASK-PRJ-00 | Revisar D-PRJ-01 a 05 e D-REQ-01 a 02, casos de uso, campos e alcance do aceite | Aprovação específica do planejamento | Decisões explicitadas e limites de aceite ratificados |
| TASK-PRJ-01 | Revisar matriz de permissões, modelo físico candidato, contratos por operação e impactos no BFF | 00 | Mapeamento operação → capacidade → filtro/erro → teste, com revisão de arquitetura |
| TASK-PRJ-02 | Implementar projeto, vínculo, autorização por contexto, árvore e arquivamento | 01 e autorização de implementação aplicável | Integrações reais, contratos e evidência de isolamento |
| TASK-REQ-01 | Implementar requisitos, histórico, consulta e matriz do recorte | 02 e decisões REQ aprovadas | Contratos e testes de histórico/concorrência, com dependências futuras explícitas |
| TASK-PRJ-03 | Integrar as telas e executar os testes e revisões da etapa | 02/REQ-01 | Relatório, atualização da rastreabilidade e decisão humana de aceite |

As pendências operacionais da Etapa 03 permanecem no backlog central. As verificações locais dessa etapa têm trilha própria. Este planejamento usa como baseline o aceite local reconhecido pelo responsável e mantém o recorte de homologação operacional em aberto. [Homologação](OPERATIONAL_HOMOLOGATION_BACKLOG.md) · [Quadro de tarefas](TASK_BOARD.md)
