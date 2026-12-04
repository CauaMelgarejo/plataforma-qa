# Etapa 04 — Hierarquia de módulos

**Estado:** desenho técnico documental. Regras de domínio em DEC-PRJ-14 a DEC-PRJ-21, DEC-PRJ-29, RT-PRJ-11/12/14/15/16/19 e CA-PRJ-01. A autorização confirma teto, normalização de nomes, arquivamento e reativação ordinária. [Decisões](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Modelo](PROJECT_REQUIREMENTS_DATA_MODEL.md) · [Estados](PROJECT_REQUIREMENTS_LIFECYCLE.md)

## Invariantes aprovados

- A raiz fica no nível 1. Cada projeto tem limite próprio, inicialmente 10, com teto 30. A redução abaixo da profundidade existente é bloqueada, incluindo módulos arquivados na medição.
- Irmãos ativos têm nomes distintos, mesmo quando os irmãos são raízes. Pais diferentes podem conter filhos de mesmo nome. A comparação ignora caixa e espaços nas extremidades, preservando o restante do nome.
- A movimentação altera o pai dentro do mesmo projeto. A subárvore conserva UUIDs, seriais e referências e acompanha o nó movido. Toda a altura da subárvore é considerada. Movimentação entre projetos e ciclos são inválidos.
- A ordenação é manual. Arquivar um módulo exige tratar descendentes e requisitos ativos associados. Arquivar ou reativar é operação auditada e preserva histórico.
- O NestJS resolve a capacidade contextual. Respostas do BFF e da interface seguem o contrato do backend. A FK do pai mantém a fronteira do projeto no banco, independentemente do cliente.

## Alternativas físicas

| Alternativa | Leitura | Escrita e integridade | Parecer |
|---|---|---|---|
| Lista de adjacência, com projectId/parentId e CTE recursiva | Prisma para consulta de filhos, SQL parametrizado para ancestrais e profundidade. Uma consulta com índice cobre árvore moderada. | Mover altera um ponteiro e posições afetadas. A FK composta cobre projeto e auto-referência simples. A árvore inteira resulta de invariantes transacionais e testes. | Recomendada. Menos dados derivados e nenhuma extensão. |
| Tabela de fechamento com ancestral/descendente | Busca de ancestrais/subárvore direta e distância persistida. | Expande muito o número de linhas em árvores profundas. Uma movimentação exige reconstruir relações dos ramos afetados em transação e revisar a consistência da tabela auxiliar. | Considerar só com evidência real de gargalo de leitura. |
| Caminho materializado com texto ou ltree | Facilita busca por prefixo e ordenação por caminho. ltree permite operadores próprios. | Mover reescreve caminhos da subárvore e revisa concorrência e índices. ltree exige extensão e integração especial com Prisma. | Não há evidência nesta etapa para introduzir a extensão ou o custo de manutenção. |
| Conjuntos aninhados | Intervalos dão leitura rápida para subárvore. | Inserir e mover exigem renumeração potencialmente extensa sob disputa. | Desfavorecido para árvore frequentemente editada. |

A lista de adjacência favorece as escritas esperadas no MVP. A recomendação assume profundidade moderada e deve ser reavaliada com plano de consulta e massa representativa. PostgreSQL 17 permite percursos recursivos e marcação de ciclos. A migration não introduz ltree. [PostgreSQL — consultas recursivas](https://www.postgresql.org/docs/17/queries-with.html) · [PostgreSQL — ltree](https://www.postgresql.org/docs/17/ltree.html)

## Estrutura e operações

| Operação | Validação, transação e resultado candidato |
|---|---|
| Criar | Validar projeto ativo e capacidade; pai nulo ou pertencente ao projeto, conforme ciclo de vida. Se raiz, nível 1. Caso contrário, profundidade do pai + 1. Conferir o teto configurado e nome ativo entre irmãos. Reservar serial por projeto/tipo na mesma transação. Proposta: inserir ao final dos irmãos ativos. |
| Consultar árvore | Aplicar vínculo e capacidade antes da busca. Carregar filhos por projeto e pai, ordenar por position/UUID. Pais e filhos em contexto histórico seguem o filtro explícito de arquivados. Consultas não expõem contagens nem IDs que o ator não possa ler. |
| Editar nome | Revalidar capacidade e estado, gerar nameKey com a mesma função da criação/reativação. Índice parcial rejeita conflito entre ativos com o mesmo pai e entre raízes. A edição de nome não altera código visual. |
| Mover | Validar origem no projeto e permissão. Pai de destino no mesmo projeto ou nulo. Rejeitar o próprio módulo e todo descendente como destino. Calcular nível de destino e altura completa da subárvore. Revalidar nomes entre irmãos de destino, atualizar parentId/posição e auditar numa transação. Proposta: fim da lista de destino, ajuste manual separado. |
| Ordenar | Entrada proposta: parentId nulo/UUID, moduleId, beforeId nulo/UUID e expectedTreeRevision. Conferir que alvo e âncora são irmãos ativos sob o pai informado e pertencem ao projeto. beforeId nulo indica fim do grupo. Rejeitar o próprio alvo como âncora. O servidor recompõe posições inteiras 1…N sob trava de Project e aplica desempate por position/UUID na leitura. Quando a posição já for a pedida, preservar a revisão. |
| Configurar limite | Validar capacidade específica. Intervalo técnico candidato 1–30 e inicial aprovado 10. Recalcular profundidade máxima incluindo arquivados sob a mesma trava de criação/movimento e recusar redução incompatível. |
| Arquivar | Exigir projeto ativo e capacidade apropriada. Bloquear se houver descendente ativo ou requisito ativo associado. Salvar data, ator e auditoria. Módulo arquivado deixa de concorrer na unicidade de irmãos ativos. |
| Reativar | Exigir capacidade, projeto ativo e pai ativo quando aplicável. Revalidar profundidade, árvore e nome. A resposta 409 preserva o estado em caso de conflito. |
| Verificar árvore histórica | Rastrear o mesmo UUID e serial através de arquivo, reativação e mudança de pai registrada na auditoria. Um estado arquivado permanece editável somente conforme fluxos de estado expressos. Dados históricos preservados não restauram permissões ou pais automaticamente. |

A posição candidata é um inteiro positivo e pode ter lacunas após arquivo. As consultas usam UUID como desempate. O comando usa âncora relativa para evitar enviar todo o conjunto da página ou ultrapassar o limite de corpo do BFF. O serviço pode reenumerar o grupo sem exigir unicidade de posição durante atualizações intermediárias. Revisão e trava definem quem grava. A lista completa orderedIds foi avaliada, mas implica payload crescente e fica fora da recomendação. Para grupos extensos, avaliar reordenação local por chave fracionária após medir o custo. Controles subir/descer e mudança de pai pelo teclado preservam equivalência ao gesto de arrastar. [Contratos REST](PROJECT_REQUIREMENTS_API_CONTRACTS.md)

### Profundidade e concorrência

Para mover a raiz de uma subárvore, usar profundidade do destino pai + 1; se destino pai for nulo, usar 1. Definir altura como o maior número de arestas entre o módulo movido e qualquer descendente incluído pela regra, com altura zero para folha. Recusar se nível novo + altura > limite. Exemplo: pai de destino no nível 8, módulo movido no nível 9 e descendente a duas arestas resulta em nível 11, recusado com limite 10.

Na árvore persistida, travar Project no início das transações de criação, alteração relevante de nome, movimento, ordenação, arquivo, reativação e ajuste de limite. Usar o mesmo bloqueio para mutações do estado do projeto que disputem com essas operações. Carregar estado após a trava e revalidar acesso da sessão antes da atualização. Operações que alterem autoridade pegam a trava global de administração antes da trava de Project; uma operação que já possui Project não deve adquirir a global depois. Os serviços que fazem mutações globais de usuário/roles precisam aplicar o mesmo protocolo de projetos afetados. [Ordem de travas e FK composta](PROJECT_REQUIREMENTS_DATA_MODEL.md#protocolo-de-transações)

Depois de travar, percorrer ancestrais do destino e descendentes do nó atual com projectId no predicado, aplicando proteção de ciclos e verificando integridade. Se houver árvore preexistente inconsistente, interromper a mutação para correção em fluxo autorizado. Os predicados de prevenção e profundidade consideram toda a árvore persistida, inclusive referências arquivadas.

Revisão de árvore aumenta junto com cada mutação que possa invalidar uma operação planejada, incluindo troca de limite ou mudança na lista ativa. Controle otimista resolve ordenações antigas, mas não substitui a trava para impedir dois movimentos recíprocos. No conflito, nenhuma árvore parcial ou evento de sucesso é gravado. Novas tentativas devem reler a revisão e o conjunto de irmãos. Para SQL bruto de domínio, usar parâmetros e mapear unicidade/versão para 409 sanitizado. [PostgreSQL — bloqueios explícitos](https://www.postgresql.org/docs/17/explicit-locking.html)

### Verificações futuras e deliberação

| Risco ou decisão | Cenário futuro e evidência |
|---|---|
| Ciclo ou destino de outro projeto | Autor com vínculo em dois projetos tenta mover entre eles, para si e para descendente. FK confirma fronteira, e serviço confirma 409/404 conforme contrato. Dois movimentos recíprocos simultâneos não produzem ciclo. |
| Redução de limite em disputa | Reduzir limite simultaneamente à criação profunda ou movimento. Uma ordem válida prevalece, sem ultrapassar o limite. Repetir com árvore histórica conforme regra humana. |
| Nome repetido entre irmãos ou reativação | Testar raízes, pais diferentes, normalização e concorrência. Um único ativo mantém a chave em corrida entre inserção e reativação. |
| Ordenação e arquivo concorrentes | Pedido de mover antes de uma âncora com revisão obsoleta falha e preserva a nova árvore. Arquivo com descendente ativo retorna conflito sem alterar estado. Teclado atende à mesma ordenação da interface em claro e escuro. |
| Revisão técnica | Fixar algoritmo para equivalência de caixa, validar desempenho da ordenação por âncora e testar constraints e contenção em banco descartável. |

## Parecer de hierarquia

Adjacência, FK composta e serialização por projeto atendem ao recorte no desenho. As decisões de domínio já cobrem profundidade com arquivados e reativação de módulos. A prova concorrente e de integridade permanece para a implementação autorizada.
