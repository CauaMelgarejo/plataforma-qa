# Etapa 04 — Ciclo de vida e auditoria

**Estado:** estados e reativação aprovados em DEC-PRJ-20/21/27/29. RT-PRJ-06 a RT-PRJ-13 fecham as regras de trabalho ativo, transferência antes de desativar o responsável, bloqueio de vínculos ordinários no arquivado, recuperação excepcional, conflitos de nome e condições de módulo/requisito. A política concreta de autorização excepcional e as condições de responsabilidade em outras transições seguem no gate. [Decisões](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Autorização](PROJECT_REQUIREMENTS_PERMISSION_MATRIX.md)

## Máquinas de estado

| Recurso | Criação | Ativo → Arquivado | Arquivado → Ativo | Durante o arquivamento |
|---|---|---|---|---|
| Projeto | Ativo. Criar em transação com vínculo inicial de gestor e autoria. | Capacidade aprovada, revisão protegida e bloqueio se houver execuções ativas quando EXEC estiver disponível. Preservar vínculos e estados dos filhos. | ADM, LQA ou LD com autorização contextual. Bloquear conflito de nome e ausência de gestor efetivo. Quando o responsável estiver desativado, aplicar a política a definir. | Consultas autorizadas. Bloquear mutações ordinárias de projeto, vínculos e filhos. Reativação e recuperação excepcional seguem autorizações próprias. |
| Módulo | Ativo em projeto ativo. Raiz nível 1 ou pai autorizado no mesmo projeto. | Projeto ativo, capacidade aprovada e ausência de descendentes ou requisitos associados ativos. | ADM, LQA ou LD com autorização contextual. Exigir projeto ativo, pai ativo quando aplicável, nível válido e ausência de conflito de nome. | Preservar árvore histórica, posição, requisito referenciado e código. |
| Requisito | Ativo em projeto ativo e módulo opcional. Título e descrição exigidos. | Capacidade aprovada, histórico e auditoria atômicos. Sai do denominador ativo sem excluir referências. | ADM, LQA ou LD com autorização contextual. Exigir projeto ativo e módulo ativo quando houver associação. | Consultas e histórico preservados. Cobertura permanece N/D nesta etapa. |

As transições usam o mesmo bloqueio de projeto adotado para as mutações que disputam seu estado. A proposta para repetições verifica primeiro visibilidade, autorização da ação e revisão. Com revisão vigente e estado alvo já alcançado, responder sucesso sem nova escrita ou evento. Com revisão defasada, admitir 409 sanitizado conforme contrato. Proposta de projeção: enquanto o projeto estiver arquivado, os filhos ficam indisponíveis para operações. Reativar o projeto restabelece a elegibilidade de filhos cujo próprio estado era ativo, observadas as guardas e a regra operacional a aprovar. Vínculos encerrados e filhos arquivados permanecem no estado anterior.

## Conciliação das transições

| Caso | Opções e efeito | Proposta |
|---|---|---|
| Arquivar projeto com execuções ativas | RT-PRJ-06 aprovou o bloqueio. | Integrar a guarda com EXEC no gate do consumidor, sem simular execuções no runtime atual. |
| Projeto arquivado sem gestor efetivo | RT-PRJ-09 aprovou recuperação excepcional mediante autorização específica e auditoria. | Definir emissor, executor, destinatário, prova, validade e alcance do procedimento. A recuperação preserva o estado arquivado e o bloqueio de mutações funcionais. |
| Módulo com requisitos ativos | RT-PRJ-11 determina bloqueio. | Realocar ou arquivar os requisitos por operações próprias, preservando história. |
| Módulo com pai arquivado | RT-PRJ-12 exige pai ativo. | Bloquear reativação do submódulo. |
| Reativação com conflito de nome | RT-PRJ-10 determina bloqueio. | Responder conflito sanitizado e preservar estado e nome. |
| Requisito associado a módulo arquivado | RT-PRJ-13 exige módulo ativo. | Bloquear reativação enquanto a condição persistir. |
| Redução de profundidade com nós arquivados | RT-PRJ-14/15 fixam teto 30, padrão dez e inclusão dos arquivados. | Medir a árvore completa; negar redução abaixo da profundidade existente. |
| Gestão de vínculos em projeto arquivado | RT-PRJ-08 bloqueia alterações ordinárias. | Conservar o histórico. Eventual ação excepcional segue RT-PRJ-09 e procedimento a aprovar. |
| Transferência e responsabilidade | RT-PRJ-07 exige transferência antes de desativar responsável de projeto ativo. | A edição do campo não concede autoridade. Definir efeitos da desvinculação e da reativação com responsável desativado durante o arquivamento. |

## Histórico funcional e trilha de auditoria

O histórico funcional pertence ao requisito e seus itens. Registrar cada mudança relevante com ator, instante, tipo e valores anteriores necessários para compreender a evolução. Itens estruturados mantêm identificadores estáveis. Edição e mudanças de posição preservam IDs. Em vez de excluir um item com referência, propor aposentadoria lógica e manutenção da consulta histórica conforme a política aprovada. Esse histórico não cria versões formais nem snapshots de execução.

Proposta concorrente: revisão incremental do agregado, validação de precondição de edição, transação única para autorizar e aplicar a alteração, gravar `RequirementHistory` e registrar sucesso em auditoria. Em revisão divergente, devolver conflito e oferecer recarregar/comparar, sem sobrepor as duas edições. Registrar só mudança efetiva. A matriz de permissão do projeto governa tanto o registro quanto o histórico exibido.

A trilha técnica reutiliza `AuditLog`, correlação por requisição e o padrão do escritor atual. Resultado, data, ator, tipo e ID do recurso e correlação permanecem em todas as famílias. A ação deve registrar sucesso na mesma transação do domínio. Rejeições de autorização e conflitos que devam ser auditados são registrados em transação independente depois do rollback, com metadados controlados e critérios de volume definidos. Ausência de contexto visível não deve expor o identificador do alvo no retorno nem no metadado não necessário. O destino e a retenção operacionais permanecem em HOM-09.

| Família | Eventos candidatos | Metadados mínimos | Aceite |
|---|---|---|---|
| Projeto | Criação, edição, transferência de responsabilidade, alteração de profundidade, arquivamento, reativação | ID de projeto, nomes dos campos alterados e revisão; IDs mínimos em transferência se necessários | CA-PRJ-02/09/10/11/15 |
| Acesso | Vínculo de membro criado/encerrado, gestor alterado, equipe vinculada/desvinculada, concessão/restrição aplicada e removida | Projeto, recurso, ID do sujeito quando pertinente, código de permissão e efeito | CA-PRJ-04 a 08, CA-PRJ-15 |
| Árvore | Módulo criado/editado/movido/reordenado/arquivado/reativado | Projeto, módulo, pai anterior/novo quando necessário e revisão de árvore. Registrar uma ação da operação em lote sem repetir toda a lista | CA-PRJ-10 a 15 |
| Requisito | Criação, edição, arquivamento, reativação | Projeto, requisito, revisão e nomes de campos, com valores anteriores no histórico funcional | CA-REQ-02/05/06, CA-PRJ-15 |
| Itens estruturados | Regra ou critério incluído, editado, reordenado ou arquivado; eventual restauração conforme ato aprovado | Projeto, requisito, tipo/ID do item e revisão. Sem texto livre integral | CA-REQ-03 a 05, CA-PRJ-15 |
| Segurança e consistência | Negação contextual, guarda impeditiva, conflito relevante e falha operacional | Contexto autorizado quando pertinente, recurso ou família, motivo técnico categorizado e correlação | CA-PRJ-05/07/08/14/15 |
| Recuperação excepcional | Solicitação e resultado da recuperação autorizada conforme RT-PRJ-09 | Correlação, ator, projeto e candidato, resultado e referência da autorização específica conforme o procedimento aprovado | CA-PRJ-05/10/15 |

Logs técnicos evitam segredos, cookies, credenciais, corpos integrais e conteúdo de requisito. A auditoria técnica continua sem consulta geral nesta etapa. O teste futuro deve demonstrar correlação, proteção contra alterações indevidas, comportamento em rollback e minimização por família. [Infraestrutura existente](../../apps/api/src/auth/identity-audit.ts) · [Homologação](OPERATIONAL_HOMOLOGATION_BACKLOG.md) · [Testes](PROJECT_REQUIREMENTS_TEST_PLAN.md)

## Regras complementares consolidadas

1. Criação ativa exige responsável ativo e vinculado. Se for pessoa diversa do criador, o cadastro apresenta e confirma a associação inicial ordinária. Exige autorização efetiva de gestão de membros no novo contexto e executa todo o cadastro em um commit. A responsabilidade principal não confere designação de gestor.
2. Transferir antes de desativar ou encerrar o vínculo do responsável de projeto ativo. Se estiver inválido durante o arquivamento, a reativação pode transferir na mesma transação, com ambas as capacidades e sucessor ativo/vinculado. Conservar a guarda do gestor e do último ADM. Auditar transição e transferência.
3. Recuperação exige projeto arquivado sem gestor efetivo. Aceitar apenas prova Ed25519 assinada offline pelo responsável pelo produto, com chave pública configurada explicitamente para o ambiente e validada pelo NestJS. A chave privada permanece fora do repositório e da aplicação. Vincular ao projeto, executor, destinatário, justificativa e prazo definidos pelo emissor. Ausência de confiança configurada, validade encerrada ou prova de outro contexto impedem uso.
4. Sob trava global e de projeto, ler estado e relógio, conferir ator ADM efetivo, destino elegível e inexistência de gestor e consumo. Estabelecer o vínculo/designação que satisfaça o predicado final, preservar DENY, persistir o consumo e o evento de sucesso no mesmo commit. O projeto permanece arquivado. Tentativas pertinentes têm auditoria sanitizada, sem exposição do artefato ou do conteúdo do projeto.
5. Requisito com prioridade omitida na criação recebe Média. Valores explícitos inválidos são rejeitados. Alteração autorizada de prioridade compõe histórico append-only. [Dados](PROJECT_REQUIREMENTS_DATA_MODEL.md) · [Node.js Crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html#cryptoverifyalgorithm-data-key-signature-callback)
