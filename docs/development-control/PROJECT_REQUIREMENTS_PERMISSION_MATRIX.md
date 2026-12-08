# Etapa 04 — Matriz granular e autorização contextual

**Atualização de 08/12/2026.** QA atua globalmente e Visualizador consulta globalmente. A política por vínculo abaixo registra decisões anteriores da Etapa 04. [Política vigente](../02-business/PERMISSIONS.md) · [Transição](DECISION_LOG.md#transição-local-para-dois-perfis--08122026)


**Estado:** perfis e ações aprovados seguem DEC-PRJ-07 a DEC-PRJ-13 e a matriz complementar da seção 14 da autorização, confirmada em RT-PRJ-05. A definição de gestor efetivo da seção 15 está aprovada. Ações próprias sem atribuição explícita continuam negadas por padrão até deliberação. [Decisões consolidadas](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Matriz oficial](../02-business/PERMISSIONS.md)

## Matriz por ação

G = escopo global. P = escopo de projeto. Em P os perfis indicam concessões padrão elegíveis para conta ativa com vínculo individual vigente no projeto, sujeitas à ação, situação do recurso e restrição explícita. Perfis: ADM, LQA (QA Lead), QA, DEV, LD (Dev Lead), VIS (Viewer). Gestor é uma designação de vínculo, com poderes efetivos avaliados pelo motor. Vincular equipe, constar como responsável principal ou possuir perfil ADM não substitui o vínculo individual.

| Capacidade candidata | Ação ou projeção | Escopo | Perfis indicados | Estado e condições |
|---|---|---|---|---|
| `prj.create` | Criar projeto | G | ADM, LQA | Aprovada. O autor recebe vínculo de gestor na mesma transação. |
| `prj.read` | Listar e consultar projeto autorizado, inclusive consulta histórica do próprio projeto | P | ADM, LQA, QA, DEV, LD, VIS | Aprovada. Em lista global, aplicar P por linha antes de paginar. |
| `prj.update` | Editar metadados ordinários | P | ADM, LQA, LD | Aprovada. Código é imutável. Profundidade e transferência seguem ações próprias. |
| `prj.archive` | Arquivar projeto | P | ADM, LQA, LD | Aprovada. Bloqueio de execuções ativas depende de EXEC (RT-PRJ-06). |
| `prj.reactivate` | Reativar projeto | P | ADM, LQA, LD | Aprovada para a operação ordinária, com vínculo vigente. Recuperação excepcional tem autorização específica. |
| `prj.depth.update` | Alterar profundidade máxima | P | ADM, LQA, LD | Aprovada. Teto 30, incluindo arquivados na validação da profundidade. |
| `prj.owner.transfer` | Transferir responsabilidade principal | P | ADM, LQA, LD | Aprovada. Transferência prévia à desativação do responsável de projeto ativo. Elegibilidade detalhada e remoção de vínculo seguem para decisão quando afetarem a responsabilidade. |
| `prj.members.manage` | Listar membros no painel de gestão, vincular e encerrar vínculo | P | ADM, LQA, LD | Gestão aprovada. Projeção e consulta de encerrados restritas a este painel como proposta. |
| `prj.members.managers.update` | Designar ou remover designação de gestor | P | Candidatos gestores efetivos com autorização expressa | Em revisão. A capacidade não deve ser presumida a partir da gestão comum de membros. |
| `prj.teams.manage` | Consultar, vincular e desvincular equipes no painel | P | ADM, LQA, LD | Aprovada. Associação sem conceder acesso por equipe ou expor o diretório global. |
| `prj.permissions.manage` | Consultar e alterar controle individual do projeto | P | ADM, LQA, LD | Gestão aprovada com delegação expressa. Separação de leitura/escrita do painel e catálogo delegável para decisão. |
| `prj.modules.read` | Consultar árvore, detalhe e arquivados autorizados | P | Candidatos ADM, LQA, QA, DEV, LD, VIS | Em revisão. Projeção reduzida e permissão de leitura própria propostas. |
| `prj.modules.create` | Criar módulo | P | ADM, LQA, QA, LD | Aprovada. Pai sempre no mesmo projeto. |
| `prj.modules.update` | Editar metadados do módulo | P | ADM, LQA, QA, LD | Aprovada. Alterar pai, posição ou situação exige ação separada. |
| `prj.modules.move` | Mover subárvore dentro do projeto | P | ADM, LQA, LD | Aprovada. Nunca entre projetos. |
| `prj.modules.order` | Ordenar irmãos manualmente | P | ADM, LQA, LD | Aprovada. Ordenação por âncora na mesma família de irmãos, com revisão da árvore. |
| `prj.modules.archive` | Arquivar módulo | P | ADM, LQA, LD | Aprovada. Bloquear descendentes ativos ou requisitos ativos associados. |
| `prj.modules.reactivate` | Reativar módulo | P | ADM, LQA, LD | Aprovada. Pai ativo quando aplicável e sem conflito de nome. |
| `prj.requirements.read` | Listar e consultar requisitos autorizados | P | ADM, LQA, QA, DEV, LD, VIS | Aprovada. As projeções não contornam filtragem de módulo/histórico. |
| `prj.requirements.create` | Criar requisito | P | ADM, LQA, QA, LD | Aprovada. Campo módulo opcional. |
| `prj.requirements.update` | Editar requisito | P | ADM, LQA, QA, LD | Aprovada. Status e código visual não são editáveis por esta ação. |
| `prj.requirements.archive` | Arquivar requisito | P | ADM, LQA, LD | Aprovada. Preservação histórica e exclusão do denominador ativo. |
| `prj.requirements.reactivate` | Reativar requisito | P | ADM, LQA, LD | Aprovada. Exigir módulo ativo quando vinculado. |
| `prj.requirements.items.update` | Gerenciar regras de negócio e critérios de aceite | P | ADM, LQA, QA, LD | Aprovada como gestão de itens estruturados. Operações específicas mantêm a revisão do requisito e a guarda do estado. |
| `prj.requirements.history.read` | Consultar histórico funcional do requisito | P | ADM, LQA, QA, DEV, LD, VIS | Aprovada, com autorização sobre projeto e requisito. Sem lista geral de auditoria. |
| `prj.traceability.read` | Consultar matriz de requisitos | P | ADM, LQA, QA, DEV, LD, VIS | Aprovada, com validação dos filtros e cobertura N/D até CASE. |

## Motor único e precedência proposta

1. Resolver sessão vigente, identidade ativa, ação e tipo de escopo a partir da rota, da política do servidor e do recurso efetivamente buscado. Ações desconhecidas, escopo incompatível ou entrada sem contexto válido não recebem concessão.
2. Para ações G, executar resolução global existente. Adicionar `prj.create` por cadastro explícito próprio. Um `ALLOW` de projeto nunca participa da resolução global. Manter separados os códigos globais administrativos atuais e os códigos novos, mesmo quando o catálogo de permissões físico é partilhado.
3. Para ações P, verificar estado do projeto e, quando aplicável, do recurso, vínculo individual vigente e restrições do ciclo de vida no mesmo contexto. Na consulta histórica, considerar somente vínculo vigente e autorizações aplicáveis à leitura. As projeções sempre filtram projeto, membro, ação e estado autorizados antes de contagem, paginação, detalhe, filtros e navegação por cursor.
4. Aplicar `DENY` global dirigido à mesma capacidade contextual em todos os projetos e `DENY` contextual naquela combinação de projeto, membro e ação. Qualquer `DENY` aplicável supera a união de concessões. Proposta de semântica a ratificar: uma restrição global de projeto só afeta capacidades contextuais expressamente cadastradas nessa categoria. Restrições já existentes como `admin.users.update` continuam incidindo sobre o código global correspondente. Definir quem pode atribuir/retirar os novos `DENY` globais e como governar seu alcance.
5. Unir capacidades válidas dos perfis ativos para aquela ação e `ALLOW` contextual vigente, elegível e explicitamente atribuído. Um perfil não remove o outro. A designação de gestor não equivale a todos os direitos de ADM e não remove qualquer `DENY`. O catálogo deve registrar quais operações admitem concessão contextual. A decisão de permitir concessões a um membro sem perfil, a granularidade de leitura/escrita administrativa e a capacidade de vincular alguém com designação de gestor ficam para deliberação.
6. Sem autorização efetiva, negar. Alterações valem para a próxima decisão após o commit, mesmo com a mesma sessão. Uma mutação em andamento é serializada com as mudanças de autoridade. Frontend usa projeção de capacidades do backend para exibir controles. Nenhuma checagem do frontend substitui uma verificação do NestJS.

### Leitura do código atual

`evaluateAuthorization` seleciona usuário ativo, papéis vigentes e permissões individuais globais admitidas pela allowlist. `hasGlobalCapability` rejeita o escopo de projeto de forma explícita. O catálogo global e seus endpoints também precisam ser inventariados ao introduzir novos registros. Uma linha no catálogo de autorização contextual não deve ampliar a lista de atribuições globais nem a projeção atual de `/auth/me`. Proposta de manter um único núcleo de decisão com duas fontes de contexto e composição no mesmo módulo de política, com testes de compatibilidade no catálogo, nas rotas administrativas e no fluxo de convites. [Motor atual](../../apps/api/src/administration/authorization.ts) · [Administração atual](../../apps/api/src/administration/administration.service.ts)

### Delegação

- Quem altera uma concessão ou restrição contextual deve ter `prj.permissions.manage` efetiva no mesmo projeto e autoridade expressa sobre a capacidade alvo. Proposta técnica a ratificar: manter a capacidade alvo efetivamente detida e marcada como delegável e exigir alcance explícito para aplicar ou retirar `DENY`. Editar para outro projeto, para identidade alheia ao vínculo ou para código global é recusado.
- Propor impedir autoatribuição de privilégio e retirada de restrição sobre si, inclusive sob composição de papéis, alterações de vínculo e devolução de uma regra ao padrão. Definir administrativamente quem pode alterar delegação de nível transitivo, autorizar promoção de gestor e manipular `DENY` global. Até decisão, manter estes casos negados por padrão.
- Avaliar ator e alvo na mesma transação, com comparação de versão e pós-condição de administração efetiva. Revogar autoridade do ator invalida novas decisões. O impacto em concessões históricas que o ator emitiu depende de regra explícita. Proposta: preservar o registro já autorizado, sem permitir nova delegação por ele. Discutir revogação em cascata somente se o responsável a exigir.
- No vínculo de equipe não atribuir papel, copiar membros, criar vínculo individual nem permitir leitura dos seus integrantes. Seleção de usuários/equipes precisa de projeção mínima aprovada, sem atribuir implicitamente `admin.users.read` ou `admin.teams.read` ao gestor de projeto.

## Proteção do último gestor efetivo

**Definição aprovada:** ao fim da mudança, cada projeto ativo mantém ao menos uma mesma conta ativa com vínculo individual vigente, designação formal de gestor e quatro capacidades efetivas: `prj.read`, `prj.update`, `prj.members.manage` e `prj.permissions.manage`, sem restrição impeditiva. A designação não concede poderes por si. A criação falha atomicamente quando o predicado não puder ser satisfeito. A desativação do responsável de projeto ativo exige transferência prévia (RT-PRJ-07). Capacidades de designação e regras de responsabilidade para desvinculação e reativação continuam distintas do conjunto mínimo.

Exigir a mesma conta evita depender da coordenação de contas que isoladamente não conseguem recuperar o conjunto mínimo. Alternativa avaliada: distribuir direitos entre gestores. É mais flexível, mas pode deixar o projeto sem conta capaz de resolver perda de acesso. Outra alternativa, permitir acesso implícito para ADM, conflita com DEC-PRJ-08. A recomendação mantém o predicado separado do último ADM.

| Operação que pode afetar a garantia | Avaliação proposta |
|---|---|
| Criar projeto | Criar projeto e vínculo inicial do gestor atomicamente e confirmar efetividade. Um `DENY` impeditivo exige rollback, conforme RT-PRJ-03/04. O contrato propõe 409 sanitizado. |
| Remover vínculo, alterar designação de gestor ou editar concessão/restrição contextual | Reavaliar ator, alvo e predicado no estado final de cada projeto afetado. Se o gesto impedir o último gestor, 409 com rollback inclusive do evento de sucesso. |
| Desativar usuário, alterar perfil, alterar concessão ou restrição global aplicável | Guardar a autoridade global de plataforma e validar cada projeto ativo afetado segundo sua política P. Determinar o conjunto sob a trava. A conta ser gestora por função ou por combinação de direitos faz parte da seleção de impacto. A restrição de um ator que continua administrador global pode afetar os projetos mesmo quando a guarda de ADM continua satisfeita. |
| Reativar projeto | Revalidar visibilidade, direito de reativação, conflitos de nome e capacidade efetiva de administração após a transição. Projeto arquivado sem gestor apto exige decisão sobre fluxo explícito. Não introduzir bypass de ADM nem mutação de vínculos arquivados por semelhança. |
| Transferir responsabilidade ou substituir gestor | Validar autorização específica e elegibilidade do destino. Fazer troca atômica com histórico e garantir o predicado no estado final. Transferir campo de responsável não concede direitos de gestor em silêncio. |
| Operações concorrentes ou em lote | Proposta técnica: adquirir primeiro a guarda administrativa global existente quando houver impacto de autoridade, depois travas dos projetos em ordem total de UUID. Reavaliar sessão, permissões, estado das entidades e predicados sob essas travas. Toda mutação capaz de afetar o predicado, inclusive reativação/criação e alteração global, deve respeitar o protocolo comum. Transações curtas e sem I/O externo. Em disputa por versão/estado, 409, com retorno de mensagem genérica e orientação de recarregar no cliente. |

A proteção global já exige uma **mesma conta ADM ativa** com as oito capacidades administrativas de GATE-SEC-01 sob a trava existente. Um projeto com gestores efetivos não satisfaz esse predicado e um ADM sem vínculo não satisfaz o predicado de projeto. Os dois predicados devem ser exercitados no mesmo teste de mudança global com impacto cruzado. [Guarda existente](AUTH_SECURITY_PERMISSION_MATRIX.md#administração-efetiva-e-emissão-delegada--aprovação-complementar)

### Compatibilidade do catálogo administrativo

`listPermissions` hoje consulta todo o catálogo e retorna escopo `GLOBAL`. `listRoles` e `getRole` projetam todas as associações de perfil. Ao atribuir um papel, `replaceRoles` exige que o ator detenha globalmente todas as permissões da associação. Como o motor rejeita uma capacidade de projeto no escopo global, semeadura direta de `prj.*` contextuais em `RolePermission` sem filtro altera projeções existentes e pode impedir atribuições legítimas dos seis perfis. `updatePermission` também resolve o código pelo catálogo e deve distinguir restrição global ao catálogo atual de uma eventual restrição global de projeto aprovada. Este é um bloqueio de integração, não um defeito observado no recorte entregue. Proposta: classificar códigos por escopo no catálogo, selecionar conjuntos por finalidade e rever em um mesmo lote leitura, atribuição e proteção global. A associação de um perfil continua não concedendo acesso sem vínculo, e uma retirada de perfil considera os projetos afetados. Testar a forma existente de `/auth/me`, os DTOs administrativos e as oito permissões essenciais antes de disponibilizar o catálogo contextual. [Implementação atual](../../apps/api/src/administration/administration.service.ts)

## Pontos de deliberação reunidos

1. Definir quem autoriza a recuperação excepcional de projeto arquivado, quem a pode executar, qual o destinatário elegível da designação e o limite da ação. A função existe na autorização, com auditoria e sem acesso implícito para ADM. A minuta atual não contém rota específica.
2. Definir atribuição independente para leitura de módulos, designação de gestores e consultas auxiliares de seleção. Definir a política para remover vínculo do responsável e a elegibilidade do responsável na retomada de projeto arquivado.
3. Fechar o catálogo delegável e a administração das novas restrições globais aplicáveis às capacidades de projeto, sem criar novas concessões pelo perfil isolado. A regra de precedência de RT-PRJ-04 já está aprovada.
4. Comprovar transações comuns e compatibilidade do catálogo global antes de habilitar as rotas contextuais. [T-PRJ-03/04 e critérios](PROJECT_REQUIREMENTS_TEST_PLAN.md) · [Contrato](PROJECT_REQUIREMENTS_API_CONTRACTS.md)

## Matriz consolidada após a aprovação complementar

| Ação | Decisão aprovada e efeito no motor |
|---|---|
| Ler módulos | Resolver `prj.read` com vínculo vigente. `prj.modules.read` permanece apenas alias documental, sem grant separado. |
| Designar gestor | Exigir gestor efetivo e capacidade expressa `prj.members.managers.update`. Proibir autodesignação. A designação e os quatro poderes mínimos não conferem a capacidade expressa. |
| Delegar ação ordinária | Membro ativo com capacidade efetiva da ação e autoridade expressa para aquela ação naquele projeto. Limitar a leitura e criação/edição ordinária de módulos e requisitos. A simples capacidade de executar a ação não autoriza delegá-la. |
| Administrar restrição global de projeto | ADM efetivo e capacidade global específica `admin.projects.global-restrictions.manage`. O DENY aplicável prevalece sobre ALLOW do projeto. Preservar as 20 capacidades do catálogo histórico de ADM e suas projeções. |
| Recuperar gestão de arquivado | ADM efetivo nominado na autorização específica do responsável pelo produto. Autorização delimitada ao projeto/executor/destinatário, com validade e uso único. A prova não outorga leitura, reativação ou concessões gerais. |

Os 26 identificadores originais mantêm rastreio. A leitura de módulos passa a alias, e a capacidade global de restrições é adicional. Além dessas ações, as relações de autoridade expressa para delegação por código compõem condições da decisão. O reteste identificou uma única deliberação residual: quem concede inicialmente e mantém as capacidades expressas de designação, delegação e administração de DENY global. A aplicação mantém negação padrão enquanto não houver fonte autorizada. [Deliberação](PROJECT_REQUIREMENTS_TECHNICAL_REVIEW.md#reteste-após-a-aprovação-complementar)

## Política vigente — RBAC aprovado em 04/12/2026

As matrizes precedentes registram o desenho histórico. Para PRJ/REQ, vale a [seção 2 da proposta aprovada](PERMISSIONS_SIMPLIFICATION_PROPOSAL.md#2-nova-matriz-de-permissões), implementada em [ProjectAuthorizationService](../../apps/api/src/projects/project-authorization.service.ts).

| Operação | Perfis |
| --- | --- |
| Consultar projetos, módulos, requisitos, histórico e matriz | ADM, LQA, QA, LD, DEV, VIS |
| Criar projeto | ADM, LQA |
| Editar, arquivar, reativar projeto, gerir membros/equipes, indicar gestor, transferir responsável e ajustar profundidade | ADM, LQA, LD |
| Criar e editar módulos/requisitos e gerir itens de requisito | ADM, LQA, QA, LD |
| Mover, ordenar, arquivar e reativar módulos; arquivar e reativar requisitos | ADM, LQA, LD |
| Recuperar projeto arquivado | ADM efetivo, com justificativa |

ADM tem alcance global na matriz. Os demais exigem vínculo individual vigente, exceto na criação de projeto. Os perfis se acumulam. A autorização é reavaliada após commit, com 404 fora do escopo e 403 para ação negada sobre recurso visível. A administração da identidade continua com o catálogo e a precedência de DENY da Etapa 03.
