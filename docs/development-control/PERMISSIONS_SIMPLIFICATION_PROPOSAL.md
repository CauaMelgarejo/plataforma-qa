# Proposta de simplificação das permissões — RBAC com vínculo de projeto

**Estado:** proposta para decisão humana, em 04/12/2026. A implementação funcional da Etapa 04 está suspensa durante a revisão. As decisões e evidências anteriores representam a política histórica. As substituições descritas abaixo só passam a valer após aprovação humana.

**Recomendação:** usar os seis perfis já existentes em uma matriz central no NestJS. Para a Etapa 04, ADM ativo tem alcance global de projetos explicitamente previsto na matriz. Para os demais perfis, cada operação exige vínculo individual vigente com o projeto. A indicação de gestor é organizacional. Os controles de identidade e o motor global da Etapa 03 ficam intactos nesta evolução.

## 1. Comparação entre os modelos

| Superfície | Política anterior ou rascunho | Proposta |
|---|---|---|
| Perfis de projeto | Perfis acumuláveis, vínculo do projeto inclusive para ADM, exceções individuais, autoridade assinada e predicados adicionais | Seis perfis acumuláveis. Uma matriz define as ações. ADM tem alcance global explícito. Os demais precisam de vínculo pessoal vigente. |
| Escrita de permissões | Concessão/restrição individual, delegação por ação e restrição global de projeto em catálogo próprio | A administração muda perfis globais e vínculos individuais. Não há edição de permissões por usuário/projeto, delegação de capacidades nem regras individuais de DENY no novo escopo de projetos. |
| Gestores | Designação, autoridade assinada e uma mesma conta com quatro capacidades simultâneas | Designação por uma operação comum de gestão. A matriz continua determinando o poder. A ausência de gestor local não inviabiliza o projeto, pois ADM efetivo pode administrá-lo. O responsável principal ativo e vinculado continua obrigatório. |
| Recuperação | Executor ADM efetivo nominado em autorização do responsável pelo produto, com prova de uso único e registro de consumo | ADM efetivo executa uma ação própria, com justificativa e auditoria transacional. A recuperação preserva o estado arquivado. A reativação é posterior e separada. |
| Identidade global da Etapa 03 | Permissões administrativas catalogadas, concessões individuais limitadas a convites, DENY explícito e proteção da última administração efetiva | Preservar integralmente no recorte atual. As políticas de identidade e convites têm finalidade própria. Eventual retirada posterior dessas exceções globais requer decisão, inventário e validação de acesso. |
| Segurança transversal | Sessão, CSRF, BFF autenticado, backend como autoridade, auditoria e integridade | Preservar íntegros. Simplifica-se a política de autorização de projetos. |

### Estado verificado no workspace

- O `AppModule` registra a fundação e os módulos de identidade e administração. Os serviços da Etapa 03 leem perfis/permissões globais e protegem a última administração efetiva. Na leitura atual, `hasGlobalCapability` recusa escopo de projeto. A partir desse ponto, a proposta evolui um único motor com resolução explícita do escopo. [Composição atual](../../apps/api/src/app.module.ts) · [Motor](../../apps/api/src/administration/authorization.ts) · [Administração](../../apps/api/src/administration/administration.service.ts)
- A Etapa 04 já tem alterações parciais da tentativa interrompida. Existem modelos Prisma, uma migration candidata, serviços/controlador de projetos, arquivos de requisitos, rotas permitidas no BFF e componentes web. Não há módulo de projetos registrado no NestJS nem rotas de páginas de projetos encontradas no App Router nesta inspeção. A lista do BFF não é evidência de que um endpoint esteja disponível no backend. Esse código é trabalho parcial preservado, sem aceite. A presença do SQL no repositório não comprova que ele foi aplicado em alguma base. [Schema](../../apps/api/prisma/schema.prisma) · [Migration candidata](../../apps/api/prisma/migrations/20261204000200_projects_requirements/migration.sql) · [Controlador parcial](../../apps/api/src/projects/project.controller.ts) · [BFF](../../apps/web/src/lib/identity-transport.ts)

## 2. Nova matriz de permissões

**Perfis:** ADM (Administrador), LQA (QA Lead), QA (QA Tester), LD (Dev Lead), DEV (Desenvolvedor) e VIS (Visualizador). A matriz abaixo é proposta para PRJ/REQ. `✓` significa ação elegível, com sessão válida, conta ativa, estado permitido e escopo satisfeito. Para usuários não ADM, é obrigatório o vínculo vigente com o projeto. A criação é uma ação global explícita sem recurso existente e cria o vínculo do criador na mesma transação. As políticas de identidade e convites e dos módulos futuros conservam matrizes próprias.

| Ação | ADM | LQA | QA | LD | DEV | VIS |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Listar e consultar projetos, módulos, requisitos, histórico e matriz | ✓ todos os projetos | ✓ | ✓ | ✓ | ✓ | ✓ |
| Criar projeto, com vínculo inicial e responsável válido | ✓ | ✓ | — | — | — | — |
| Editar, arquivar ou reativar projeto | ✓ | ✓ | — | ✓ | — | — |
| Associar/desassociar membros e equipes do projeto | ✓ | ✓ | — | ✓ | — | — |
| Designar ou retirar indicação de gestor e transferir responsável | ✓ | ✓ | — | ✓ | — | — |
| Criar e editar módulos ou requisitos e gerir seus itens estruturados | ✓ | ✓ | ✓ | ✓ | — | — |
| Mover, ordenar, arquivar e reativar módulos e ajustar profundidade | ✓ | ✓ | — | ✓ | — | — |
| Arquivar ou reativar requisitos | ✓ | ✓ | — | ✓ | — | — |
| Recuperar administrativamente projeto arquivado | ✓, com ADM efetivo e justificativa | — | — | — | — | — |
| Alterar perfis globais de usuários | Política global vigente da Etapa 03 | — | — | — | — | — |

Regras operacionais do motor:

1. Validar a sessão, a conta ativa, a ação catalogada e o recurso real. Autorizar no NestJS e manter origem, CSRF e fronteira BFF.
2. Resolver os perfis vigentes no banco. Para PRJ/REQ, um perfil ADM ativo concede alcance de todos os projetos previsto na tabela. Chamadas de recuperação também exigem o predicado de ADM efetivo usado na Etapa 03. Para todos os outros perfis, consultar vínculo individual ativo com o projeto do recurso.
3. Unir as ações dos perfis do usuário nesse escopo e verificar o estado e os bloqueios de domínio. Um DEV isolado, por exemplo, consulta PRJ/REQ, mas não edita. Um usuário QA + DEV pode editar como QA em seus projetos vinculados. As ações de avaliação e execução de CASE ficam no gate desse módulo.
4. Negar ação sem regra declarada. Listas, busca, histórico, matriz, contagens e cursores aplicam o escopo antes do resultado. Recurso fora do alcance recebe 404 equivalente a inexistente. Ação negada sobre recurso visível recebe 403. Registros arquivados são consultáveis dentro do escopo, com mutações restritas às transições expressas.
5. Aplicar mudanças de perfil, vínculo ou desativação na próxima decisão do backend após o commit, inclusive na mesma sessão. Nunca inferir autoridade a partir do menu, da equipe ou da designação de gestor. Para identidade global, a precedência de DENY e os códigos legados permanecem como estão.

**Trade-off explícito:** os perfis funcionais são globais. Um QA vinculado aos projetos A e B tem a mesma elegibilidade funcional nos dois. A versão simplificada não representa “QA em A e somente Visualizador em B” para a mesma conta. A união de perfis é deliberada. A adoção desse modelo deve validar os usos reais e evitar converter um requisito de segregação em acesso excessivo.

## 3. Modelo de dados proposto

| Entidade | Tratamento |
|---|---|
| `User`, `Role`, `UserRole` | Reusar usuários, seis perfis, múltiplos vínculos de perfil e histórico de concessão/revogação. Nenhuma role por projeto. |
| `Permission`, `RolePermission`, `UserPermission` | Preservar para a Etapa 03, inclusive ALLOW de convites e DENY global legado. Para PRJ/REQ, a associação perfil → ação é uma matriz central revisável em código. Evitar cadastrar capacidades funcionais no catálogo global anterior. |
| `Project` | Preservar código imutável, estado, responsável principal, profundidade e revisões. |
| `ProjectMember` | Preservar vínculo único ativo por projeto/usuário, autor e datas de vigência. Manter indicação administrativa de gestor como metadado de organização. Um novo vínculo não reabre o antigo. |
| `ProjectTeam`, `Team`, `TeamMember` | Conservar para associação organizacional. Equipe vinculada não habilita seus integrantes automaticamente. |
| `ProjectModule`, `Requirement`, `RequirementBusinessRule`, `RequirementAcceptanceCriterion`, `RequirementHistory`, `ProjectSequence` | Preservar relações do domínio, revisões, identificadores sequenciais, histórico e integridade entre projetos. |
| `AuditLog` | Reusar trilha de ator, ação, recurso, resultado e correlação. Auditar alterações de perfil/vínculo, designações, transferências, recuperação e mutações. Para operações ADM transversais sensíveis, distinguir no evento o alcance global autorizado e minimizar dados. |
| `ProjectPermission`, `ProjectGlobalRestriction`, `ProjectSpecialAuthority`, `ProjectRecoveryAuthorization` | Omitir da implementação futura se ainda forem só rascunhos. Se já houver registros, inventariar e preservar antes de desativar. Não apagar histórico nem converter automaticamente exceções em acesso. |

Preservar unicidade de vínculo vigente, FKs de projeto/usuário, relações compostas para árvore e requisitos e histórico append-only. Manter transações nas mudanças de autoridade, encerramento de vínculo e alterações críticas de projeto. A guarda de responsável principal fica explícita nos comandos que desativam usuários, encerram vínculos, transferem responsabilidade ou reativam projetos. A proposta elimina a busca por um gestor com quatro poderes simultâneos a cada mutação e preserva a guarda da última administração efetiva.

## 4. Fluxo de administração de usuários

1. ADM usa a tela de usuários para convidar, consultar, reativar/desativar e gerenciar perfis conforme a autorização global vigente. Cadastro continua por convite, com expiração, revogação e respostas de privacidade já aprovadas. Delegados de convites continuam operando só sob o recorte instalado da Etapa 03.
2. A edição de perfis mostra os seis nomes padronizados, com descrição breve de suas funções. O produto pode mapear QA Tester ao código `QA` já persistido, sem mudar códigos da API ou dados existentes.
3. Antes de conceder ADM, mostrar que habilita todos os projetos da Etapa 04, registrar justificativa e usar a autorização/versão esperada do fluxo existente. Preservar a proibição de autoelevação e a guarda transacional do último ADM. Uma conta sem perfil funcional pode manter autoatendimento de identidade, no recorte já aprovado.
4. A desativação revoga sessões. Se o usuário for responsável principal de algum projeto ativo, bloquear até transferir a responsabilidade. Evidência e mensagens seguem o envelope sanitizado, sem expor outros projetos a quem não pode consultá-los.
5. Preservar a interface de exceções administrativas da Etapa 03 enquanto ainda houver convites delegados e restrições globais legadas. Separar visualmente essa seção do painel de acesso a projetos. A versão simplificada não apresenta edição de ALLOW/DENY por projeto.

## 5. Fluxo de associação de projetos

1. No projeto, ADM autorizado ou LQA/LD vinculado abre **Membros**. A busca de candidatos retorna apenas campos mínimos e elegíveis para aquela operação.
2. Ao associar usuário ativo, o painel mostra os perfis vigentes para explicar o acesso que o vínculo habilitará. A ação não atribui ou altera perfis globais. Equipes podem ser associadas em fluxo próprio, sem copiá-las para a lista de membros.
3. A designação opcional de gestor usa a mesma matriz de gestão com validação de membro ativo e perfil elegível (ADM, LQA ou LD). A indicação não amplia capacidade. Alteração de perfis e designação têm trilhas distintas. Quando o último indicado deixar de ser elegível, o painel pode indicar **Sem gestor local**, mantendo ADM apto a administrar.
4. Para encerrar vínculo, validar versão do projeto e se o usuário é o responsável principal de projeto ativo. Se for, exigir transferência anterior para pessoa ativa e vinculada. Registrar fim do vínculo e autor e preservar o registro. A próxima decisão de acesso de não ADM deve negar a consulta ou escrita.
5. Na criação, tornar o vínculo inicial explícito. Criador ADM/LQA é associado e indicado como gestor conforme DEC-PRJ-06. Se o responsável inicial for outra conta elegível, mostrar confirmação de associação inicial, vincular pessoa e projeto na mesma transação e preservar a responsabilidade ativa desde a criação. Responsabilidade é independente da designação de gestor.

## 6. Recuperação administrativa

- **Quando usar:** ADM efetivo entra no detalhe de projeto arquivado para restabelecer gestão local ou regularizar a responsabilidade atribuída. Em projeto ativo, usar operações comuns de gestão onde a integridade permitir.
- **Ação proposta:** enviar revisão esperada, justificativa e identificação dos usuários escolhidos para a recuperação. No backend, validar conta ADM efetiva, projeto arquivado, destino ativo, perfil de gestão quando houver designação e vínculo vigente ou associação ordinária explicitamente selecionada na operação. Rejeitar conflito de revisão ou transição concorrente sem efeitos parciais. Sem chave de produto, prova assinada ou autorização de uso único.
- **Efeito:** ajustar apenas membros/designação e, quando indicado, responsabilidade. Preservar o estado arquivado, os registros, as capacidades por perfil e as guardas de responsável e de administração. Reativação posterior, separada, exige autorização ordinária, nome sem conflito e responsável ativo/vinculado. Casos futuros de execução ativa continuam vinculados a EXEC.
- **Auditoria:** registrar ator, alvo, justificativa, mudanças mínimas, situação antes/depois, horário, resultado e correlação. Registrar recusas relevantes conforme a política existente, sem divulgar dados de projeto no erro. O commit bem-sucedido inclui a trilha e a alteração. Repetir pedido com revisão antiga não duplica alteração. [Trilha de auditoria existente](AUTH_SECURITY_POLICIES.md#auditoria-de-identidade)

## 7. Decisões anteriores que serão substituídas após aprovação

| Identificador histórico | Mudança proposta |
|---|---|
| DEC-PRJ-07 e RT-PRJ-05 | Substituir a parte da matriz que pressupõe autoridade contextual individual, delegação ou restrição especial. Preservar os perfis e ações sem impacto. |
| DEC-PRJ-08 | Vínculo passa a ser obrigatório para não ADM. ADM tem alcance de projeto explícito na matriz. |
| DEC-PRJ-09 e RT-PRJ-01/02/03 | Substituir o predicado de quatro poderes na mesma pessoa, a designação como condição de poder e o rollback por falta dessa combinação pela guarda de responsável e pelo alcance de administração previsto para ADM. Preservar a indicação inicial de gestor como organização. |
| DEC-PRJ-11/12 e RT-PRJ-04 | Adiar concessões e restrições individuais no escopo de projeto, delegação por ação e DENY global de projeto com efeito contextual. Preservar as prioridades de restrições de identidade global. |
| RT-PRJ-09 e GATE-PRJ-01 | Substituir prova assinada, autoridade concedente e uso único pela recuperação administrativa de escopo restrito, justificada, auditada e separada da reativação. |
| GATE-PRJ-03 e complemento de autoridade concedente | Substituir a fonte de concessões nominadas de designação, delegação e restrições globais pelo RBAC, pelo vínculo e pela gestão administrativa comum. Preservar seletor mínimo, escopo do recurso e segregação entre identidade e projetos. |
| RN-ACL-01, CA-ACL-01 e matriz de permissões oficial | Ajustar exclusivamente os trechos relativos a acesso ADM, exceções individuais de projeto e alcance. Preservar negação padrão, controle no backend, isolamento de não ADM, múltiplos perfis e limites dos consumidores futuros. |
| DEC-SEC-03, RT-SEC-05 e CA-SEC-13 | Preservar o motor central e as regras globais. Complementar o contrato com avaliação de escopo PRJ/REQ. Reinterpretação de “granular” para projetos passa pela matriz de ações, sem exceções nominais. Não há substituição do comportamento de identidade global nesta proposta. |

A aprovação anterior de concessões continuadas e recuperação assinada permanece como evidência de uma decisão substituível, inclusive o complemento que atribuiu a autoridade ao responsável pelo produto. Não reescrever registros, relatórios ou resultados de testes anteriores.

## 8. Decisões e pendências preservadas

- **Etapa 03:** decisões DEC-SEC-01 a 30, RT-SEC-01 a 10 e GATE-SEC-01 a 03 no recorte de identidade. Preservar especialmente sessões e revogação, último ADM, bloqueio de autoelevação, senhas e corpus offline, convite e privacidade do 202, desativação, recuperação de senha, logs e validade dos 122 testes históricos.
- **Etapa 04:** DEC-PRJ-01 a 06, 10, 13 a 30, salvo a delimitação de autorização da reativação. Preservar RT-PRJ-06 a 08, 10 a 26 nas partes de domínio, histórico, interfaces, segurança, evidência e testes. Preservar GATE-PRJ-02 e GATE-PRJ-04, inclusive responsabilidade e prioridade Média por omissão. As únicas alterações são as delimitadas na seção 7 e na matriz.
- **Governança:** CA-FUND-022, CA-DS-05 e seus 20 cenários assistivos, PEN-001 a PEN-005, HOM-01 a HOM-14, pendências parciais da Etapa 03, recuperação/corpus real e homologação. CASE, EXEC, arquivos e exportações mantêm as dependências futuras. A publicação segue condicionada a aceite e autorização própria.

## 9. Critérios de aceite revisados

Manter os 28 identificadores e a trilha dos critérios originais. Os resultados abaixo são esperados **após aprovação e verificação**, com hipóteses e evidência explícitas.

| Critério | Proposta de verificação |
|---|---|
| CA-ACL-01 | ADM ativo tem somente as ações previstas, com alcance global no recorte. Não ADM sem vínculo recebe 404 neutro, inclusive com equipe associada. Não ADM vinculado sem ação recebe 403. Dev isolado sem escrita PRJ/REQ. Arquivos, exportações e cenários continuam dependentes de teste futuro. |
| CA-PRJ-02/04/05 | Cadastro estabelece vínculos e responsável coerentes no mesmo commit. Mudanças de vínculo/designação seguem a matriz, geram auditoria e preservam histórico. Sem gestor local, ADM efetivo pode designar ou recuperar conforme o estado, sem apagar a guarda de responsável ou último ADM. |
| CA-PRJ-06/07/08 | Equipes não concedem acesso. Perfis + vínculo controlam ações, com verificação no backend e mudança sem relogin. Nenhuma concessão individual de projeto é exigida para o aceite futuro dessa versão. Isolamento provado em listas, detalhes, vínculos, filhos, matriz, busca e paginação. |
| CA-PRJ-09/10/14/15 | Arquivados legíveis por escopo. Escrita comum recusada. Recuperação por ADM efetivo com justificativa e evento no mesmo commit, sem reativação. Ações concorrentes não derrubam as guardas, não duplicam vínculo/evento e preservam a revisão. |
| CA-PRJ-16/17/18/19 | Interface oferece somente ações compatíveis com a matriz recebida e backend mantém autoridade. Acessibilidade/regressão, P95 e 20 sessões seguem metas e métodos vigentes, sem presumir ganhos. Reexecutar 122 testes, rastrear qualquer evolução e confirmar ausência de novos módulos. |
| CA-REQ-07 | A matriz aplica o mesmo escopo de projeto, incluindo contagem, filtros e cursor, com cobertura N/D sem CASE. |

CA-PRJ-01/03/11/12/13 e CA-REQ-01/02/03/04/05/06/08 mantêm a regra de domínio e evidência anteriores, sob o novo escopo comum. CA-SEC-12/13/14/15 mantêm sua avaliação histórica de identidade e exigem regressão do comportamento global. Se a remoção futura de overrides globais for aprovada separadamente, revisar esses critérios e seus contratos antes da mudança.

## 10. Estratégia de adequação da Etapa 03 e impacto técnico

| Área | Adequação após aprovação |
|---|---|
| Motor | Reusar carregamento da conta ativa/papéis e sessão. Substituir no rascunho de PRJ/REQ a avaliação de autorizações assinadas e efeitos individuais por uma matriz central de ações com alcance do projeto. Preservar `evaluateAuthorization`, catálogo, precedência de DENY e predicado de ADM efetivo no global. O alcance de ADM em PRJ/REQ se limita ao recorte da matriz. |
| REST, BFF e contratos | Manter membros, equipes e designação em escopo de projeto com capacidade comum. Omitir os três endpoints de política individual (API-A01/02/03), restrição global de projeto do desenho e a rota adicional anunciada para registrar autoridades assinadas. Substituir o POST de recuperação assinada por operação administrativa específica no projeto, com corpo fechado de revisão, justificativa e alvos. Preservar REST versionado, envelope, BFF de lista fechada, geração OpenAPI/tipos e SSR de identidade. |
| Frontend | Usar telas de perfil global, membros/equipes, indicação de gestor, transferência e recuperação administrativa. Retirar do escopo proposto catálogos de exceções contextuais, delegação e UI da prova assinada. Usar as capacidades efetivas enviadas pelo backend para exibição e tratar mudanças com refresh. Manter Design System, dois temas, feedback e acessibilidade. |
| Catálogo global e auditoria | Manter `GET/PUT /users/{userId}/permissions` e as delegações atuais de convite na Etapa 03. Omitir referências a novos códigos contextuais no catálogo global legado. Reutilizar AuditLog e revisão, com evento específico de recuperação e justificativa. |

O alcance global de ADM no novo domínio não dá à conta permissão para expor e-mail de usuário, dados de convites ou logs legados fora da política de identidade. A análise futura de substituir os três ALLOW de convite por concessões de perfis deve considerar contas delegadas, resposta 202 uniforme e ausência de leitura de diagnóstico. Fica adiada.

## 11. Estratégia de continuidade da Etapa 04 e migração segura

1. **Após aprovação humana**, registrar as substituições de regras e atualizar os anexos oficiais, matriz, critérios, plano e gate. Classificar os lotes interrompidos como rascunho em revisão, sem concluir TASK-PRJ-00/01 por inferência.
2. Preservar o diff, artefatos e resultados existentes. Em ação posterior autorizada, inventariar a tabela de migrations apenas em ambientes autorizados e verificar presença de dados. Não editar retrospectivamente uma migration já aplicada a ambiente persistente ou compartilhado. Não considerar a prévia atual como ambiente para experimentar.
3. Se a migration candidata tiver sido apenas escrita ou aplicada somente em base descartável confirmada, consolidar o candidato simplificado sob nova revisão rastreada e validá-lo em base vazia e sobre cópia sintética da Etapa 03. Se houver aplicação persistente ou dados, usar migration aditiva ou transição compatível. Preservar históricos de efeitos, provas e auditoria. Nenhum DROP de estrutura persistente sem decisão e plano próprios.
4. Caso exista dado de controle antigo, produzir relatórios de compatibilidade antes da troca: usuários que adquiririam novos projetos pela regra ADM, quem perderia ALLOW de projeto e quem ganharia acesso com retirada de DENY. Exigir validação dessas diferenças, separar casos conflitantes e aplicar só após decisão. Não traduzir ALLOW/DENY em papel global ou vínculo automaticamente. Evitar negação antiga ignorada silenciosamente em cutover.
5. Validar integridade, histórico e regressões em PostgreSQL descartável. Planejar reversão de aplicação e banco para incapacidade de acesso ou diferenças excessivas, sem restaurar autoridade revogada ou perder trilha. Em fase com dados, manter compatibilidade de leitura e estratégia de reversão testada até o aceite. As pendências de infraestrutura ficam fora da decisão.
6. Retomar lotes de dados, autorização, projetos/requisitos, interfaces, contratos e verificação depois do gate revisado. Manter CASE/EXEC fora da Etapa 04 e concluir apenas critérios comprovados.

## 12. Riscos, medidas e redução estimada

| Risco | Medida proposta |
|---|---|
| Uma conta ADM passa a ter alcance maior | Papel sensível e nominativo. Revisar titulares, explicitar alcance na concessão, preservar proibição de autoelevação e guardas transacionais. Auditar atribuições e mutações críticas de ADM. Usar a conta administrativa apenas para tarefas que exigem esse perfil. |
| Rotina de recuperação sob um único ADM | Ação de propósito estreito, destinatários elegíveis, justificativa exigida, revisão esperada, projeto arquivado e somente alteração administrativa. Auditar sucesso/recusa relevante e revisar eventos pelo processo operacional aprovado. |
| Perfil global amplia ações em todos os projetos vinculados | Aceitar expressamente esse trade-off. Revisar perfis antes de associar usuário. Se houver caso formal de perfis diferentes por projeto, avaliar papéis por vínculo mais tarde, mediante aprovação específica. |
| Remover DENY de projeto ou prova anteriormente persistida altera acesso | Inventariar registros e diferenças de acesso, bloquear conversão silenciosa e preservar histórico. Manter DENY global de identidade pela lógica vigente. |
| Projetos sem gestor local | Mostrar estado, manter responsável principal ativo/vinculado e ter ADM efetivo disponível. Designação chama matriz comum e não cria direito novo. |
| Erro de alcance em listagens e caminhos menos visíveis | Aplicar escopo antes do acesso/contagem, evitar vazamento por cursor, 403/404 consistente e testes com dois projetos e múltiplas sessões. |
| Edição/desativação concorrente | Verificar invariantes sob transação, revisão esperada e ordem consistente de travas entre administração e projeto. Usar teste com duas conexões reais. |

**Redução estimada no desenho:** o schema parcial contém 13 modelos da Etapa 04. O candidato manteria nove ao adiar quatro tabelas de políticas excepcionais, uma redução de aproximadamente **31% nos modelos dessa etapa**. Nenhuma das 13 entidades da Etapa 03 entra nessa conta. No inventário revisado de 51 operações candidatas, retirar os três endpoints de permissão individual e a administração de restrições globais e substituir a recuperação assinada por uma operação comum leva a **47 operações candidatas**, antes de ratificar interfaces e contratos. A rota de protocolo de autoridades que chegou ao rascunho do BFF não integra essa conta. A redução principal é eliminar emissão/consumo de provas, gestão de chaves, delegação, ordenação de overrides e o predicado composto de gestor. Esses números são estimativas de desenho e não medições de desempenho.

## 13. Plano de testes

| Camada | Evidência requerida após aprovação |
|---|---|
| Unidade do motor | Tabela de ações para seis perfis, sem perfis, conta inativa, ADM sem vínculo, não ADM vinculado/desvinculado, composição de papéis, projeto arquivado e ação desconhecida. Designação não altera a tabela. |
| HTTP e BFF | ADM lê/muta conforme matriz em projetos distintos. Não ADM recebe 404 fora do escopo e 403 para ação em projeto visível. Validar sessão, CSRF, URI, payload, paginação e ausência de vazamento em filtros/contagens/subrecursos. Respostas de erro e feedback preservam os contratos existentes. |
| PostgreSQL e concorrência | Aplicação/reaplicação autorizada de migrations, FKs e unicidade, concorrência de desativação/transferência e de papéis do último ADM, bloqueio de responsável, histórico de vínculos e efeito de revogação na sessão existente. Recuperação justificada com revisão, rollback em erro e auditoria sem duplicação. |
| E2E e acessibilidade | Criar e vincular projeto, editar perfis, designar/transferir responsável, consultar/recuperar arquivado e administrar membros. Testar teclado, estados, foco, claro/escuro, viewport estreito e controles conforme matriz. CA-DS-05 mantém a obrigação assistiva real. |
| Regressões da Etapa 03 | Preservar a baseline histórica de 122 testes. Manter testes de autenticação/senhas/corpus, convite/202 delegado, recuperação de senha, revogação de sessões e último ADM. Preservar as asserções de precedência DENY versus ALLOW que cobrem o catálogo global e seu efeito imediato. |
| Testes que mudam de expectativa | Atualizar apenas cenários de PRJ/REQ que exigiam vínculo de ADM, autorizações assinadas/replay de uso único de projeto, grants/DENY de projeto, delegação de ação ou quatro capacidades do último gestor. Substituí-los por testes de alcance explícito, revogação por vínculo/perfil, controles de recuperação e guardas de dados. O teste global de `hasGlobalCapability` que rejeita o escopo de projeto deve permanecer, com provas do novo ramo contextual. Preservar registros e resultados antigos. |
| Capacidade e entrega | Executar a meta histórica P95 ≤ 500 ms nas consultas comuns com massa fictícia e 20 usuários, no ambiente autorizado. Rodar lint, formatação, tipagem, builds, contrato e regressão visual depois de ajustar o código, sem reclassificar pendências operacionais. |

As evidências específicas de replay do BFF, proteção de tokens de convite e privacidade de recuperação de conta continuam válidas e independem da retirada proposta de artefatos assinados de projeto. Nenhuma verificação dinâmica foi executada nesta análise.

## 14. Parecer técnico

**Favorável à aprovação da proposta**, com duas consequências a aceitar expressamente: acesso PRJ/REQ transversal para ADM ativo, e os mesmos perfis funcionais do usuário em todos os seus projetos vinculados. A recomendação preserva a política da Etapa 03 e a segurança da identidade, reduz exceções e deixa as ações de recuperação e de gestão atribuíveis e auditáveis. O código parcial deve permanecer preservado até a aprovação da nova matriz, das regras substituídas e da estratégia de transição.

[Decisões da Etapa 03](AUTH_SECURITY_APPROVED_DECISIONS.md) · [Decisões da Etapa 04](PROJECT_REQUIREMENTS_APPROVED_DECISIONS.md) · [Aceite histórico da Etapa 03](AUTH_SECURITY_ACCEPTANCE_MATRIX.md) · [Critérios atuais da Etapa 04](PROJECT_REQUIREMENTS_ACCEPTANCE_CRITERIA.md) · [Homologação operacional](OPERATIONAL_HOMOLOGATION_BACKLOG.md)

**STATUS: AGUARDANDO APROVAÇÃO DO MODELO SIMPLIFICADO DE PERMISSÕES.**
