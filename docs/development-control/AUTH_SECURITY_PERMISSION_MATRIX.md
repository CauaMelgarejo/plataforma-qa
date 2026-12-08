# Etapa 03 — Matriz granular de permissões

**Atualização de 08/12/2026.** O catálogo operacional e as permissões individuais deste documento foram substituídos pela política de dois perfis. A matriz abaixo registra a política da Etapa 03. [Política vigente](../02-business/PERMISSIONS.md) · [Transição](DECISION_LOG.md#transição-local-para-dois-perfis--08122026)


**Estado:** DEC-SEC-01 a DEC-SEC-04, DEC-SEC-20, DEC-SEC-27 e precedência oficial aprovadas. Os códigos e as proteções adicionais abaixo compõem o detalhamento técnico para revisão antes de implementar. [Decisões aprovadas](AUTH_SECURITY_APPROVED_DECISIONS.md) · [Matriz oficial](../02-business/PERMISSIONS.md)

## Perfis e categorias de acesso

| Código oficial | Perfil | Operações próprias | Operações administrativas por perfil |
|---|---|---|---|
| ADM | Administrador | Sim | Matriz administrativa inicial abaixo |
| LQA | QA Lead | Sim | Sem autorização por perfil. Pode receber concessões explícitas de convite. |
| QA | QA | Sim | Sem autorização por perfil. Pode receber concessões explícitas de convite. |
| DEV | Dev | Sim | Sem autorização por perfil. Pode receber concessões explícitas de convite. |
| LD | Dev Lead | Sim | Sem autorização por perfil. Pode receber concessões explícitas de convite. |
| VIS | Viewer | Sim | Sem autorização por perfil. Pode receber concessões explícitas de convite. |
| Sem perfil atribuído | Conta ativa recém-cadastrada, se ainda não recebeu perfil | Sim | Somente as concessões explícitas de convite, se autorizadas separadamente. |

Os seis perfis são registros de sistema, com código estável e associação múltipla por usuário. O convite estabelece a identidade verificada pelo fluxo e o vínculo a seu destinatário. A associação a perfis ou equipes é uma ação separada, autorizada e auditável. Ser membro de uma equipe não concede autorização por si. Os seis perfis e a regra de negação por padrão preservam os limites da [matriz oficial](../02-business/PERMISSIONS.md).

## Motor no backend

1. Identificar a operação e o recurso por rota e parâmetros validados. Denegar quando a ação, o recurso ou o escopo não forem reconhecidos.
2. Verificar sessão vigente e usuário ativo. Login público verifica credenciais e estado, usa resposta uniforme para falhas e é independente de perfil.
3. Confirmar propriedade em operações próprias. Para ações administrativas, confirmar o escopo global autorizado. Preparar o contexto de política com um campo de escopo de projeto, fechado por padrão até a Etapa 04. Encaminhar o recurso ao motor por seu identificador interno, sem confiar em papel ou escopo enviados pelo navegador.
4. Aplicar restrição explícita válida para aquela ação e escopo antes de combinar concessões por perfil e concessões individuais admitidas. Sem concessão aplicável, negar. Autorização para administrar permissões é independente das atividades de QA.
5. Consultar o estado atual do PostgreSQL em cada operação protegida. Envolver decisões dependentes de escrita e alterações sensíveis na mesma transação da operação, com isolamento ou bloqueio documentado para evitar uma janela entre autorização e gravação. Depois de uma revogação confirmada, toda nova decisão observa a regra atual. Se uma escrita já estiver em andamento, o ponto de serialização define se ela ocorreu antes da mudança ou se deve ser recusada.

Os códigos `auth.self.*` representam políticas contextuais fixas. São decorrentes de identidade ativa e propriedade, sem concessão administrativa editável. O catálogo editável desta fase só admite restrições explícitas nas ações administrativas listadas e concessões individuais nas três ações de convite. A conta inativa ou a sessão inválida continuam impedindo toda ação própria. A proteção da última administração efetiva é obrigatória conforme RT-SEC-04. O predicado mínimo está sujeito ao fechamento do gate. [NestJS Guards](https://docs.nestjs.com/guards) · [Modelo de dados](AUTH_SECURITY_DATA_MODEL.md)

## Operações públicas e próprias

| Código | Recurso e operação | Escopo e condição | Perfis | Concessão ou restrição individual | Aceite e teste relacionado |
|---|---|---|---|---|---|
| `auth.public.login` | Criar sessão por credencial | Identidade ativa, credencial válida, CSRF e limites | Todos | Fora do catálogo administrativo. Estado da conta e política da sessão determinam o acesso. | CA-SEC-04, 06, 20 · TEST-SEC-04, 06, 20 |
| `auth.public.invitation.validate` | Verificar convite | Token válido do destinatário, CSRF e limite | Público | Fora do catálogo. A validação não consome o token. | CA-SEC-02, 03, 09 · TEST-SEC-02, 03, 09 |
| `auth.public.invitation.accept` | Cadastrar por convite | Convite utilizável, senha válida e uso único | Público | Fora do catálogo. O cliente não designa perfil ou usuário de destino. | CA-AUTH-01, CA-SEC-02, 03, 18 · TEST-SEC-AUTH, 02, 03, 18 |
| `auth.public.password.recover` | Solicitar, validar e concluir recuperação | Resposta neutra por conta. Token válido para conclusão, CSRF e limites. | Público | Fora do catálogo. O token determina a conta elegível. | CA-AUTH-01, CA-SEC-08, 09, 20 · TEST-SEC-AUTH, 08, 09, 20 |
| `auth.self.read` | Ler a própria identidade e sessão atual | Conta e sessão vigentes | Todos | Propriedade obrigatória. Sem delegação ou substituição de sujeito. | CA-SEC-06, 07 · TEST-SEC-06, 07 |
| `auth.self.password.change` | Alterar a própria senha | Conta e sessão vigentes, senha atual e nova senha válida | Todos | Só o usuário autenticado. Administrador usa fluxos aprovados de administração, sem definir senha de terceiros. | CA-SEC-05, 07, 19 · TEST-SEC-05, 07, 19 |
| `auth.self.sessions.read` | Consultar sessões próprias | Conta e sessão vigentes | Todos | Filtro de propriedade no banco. Sem listar sessões de terceiros. | CA-SEC-06 · TEST-SEC-06 |
| `auth.self.sessions.revoke` | Encerrar sessão própria ou fazer logout | Conta e sessão vigentes e sessão alvo própria | Todos | Revoga somente o alvo. Sem transferir o direito a outro ator. | CA-SEC-06, 07, 18 · TEST-SEC-06, 07, 18 |
| `auth.self.sessions.activity` | Registrar atividade própria | Sessão vigente e renovação dentro dos limites | Todos | Renovação limitada à sessão atual. | CA-SEC-06, 07, 20 · TEST-SEC-06, 07, 20 |
| `auth.local.admin.bootstrap` | Criar o primeiro ADM | Comando local controlado, sem administrador existente | Operador local autorizado | Sem acesso HTTP ou delegação via perfis. | CA-SEC-01, 16, 18 · TEST-SEC-01, 16, 18 |

## Operações administrativas globais

Em todas as linhas, `DENY` explícito vence qualquer concessão aplicável. Sem papel ADM ou um `ALLOW` individual admitido pela operação, negar. A coluna de teste especifica também os casos negativos que devem ser exercitados além do caminho autorizado.

| Código | Recurso e operação | Escopo | Perfis autorizados por padrão | Concessão individual | Restrição | Critério · teste candidato |
|---|---|---|---|---|---|---|
| `admin.users.read` | Listar e abrir usuários | Global | ADM | — | DENY | CA-SEC-13, 15 · TEST-SEC-13/15, consulta fora do perfil |
| `admin.users.update` | Alterar nome de exibição de usuário | Global | ADM | — | DENY | CA-SEC-15, 16 · TEST-SEC-15/16, corpo com promoção rejeitado |
| `admin.users.deactivate` | Desativar e revogar sessões | Global | ADM | — | DENY | CA-SEC-10, 18 · TEST-SEC-10/18, último ADM e corrida |
| `admin.users.reactivate` | Reativar conta com justificativa | Global | ADM | — | DENY | CA-SEC-10, 16 · TEST-SEC-10/16, sessões antigas permanecem revogadas |
| `admin.sessions.revoke` | Encerrar sessões de usuário autorizado por política administrativa | Global | ADM | — | DENY | CA-SEC-07, 15, 16 · TEST-SEC-07/15/16, sessão alvo e escopo |
| `admin.teams.read` | Listar ou abrir equipes e membros | Global | ADM | — | DENY | CA-SEC-11, 13 · TEST-SEC-11/13, equipe arquivada e acesso negado |
| `admin.teams.create` | Criar equipe | Global | ADM | — | DENY | CA-SEC-11, 16 · TEST-SEC-11/16, nome inválido ou conflito |
| `admin.teams.update` | Atualizar dados de equipe | Global | ADM | — | DENY | CA-SEC-11, 15 · TEST-SEC-11/15, tentativa em equipe arquivada |
| `admin.teams.archive` | Arquivar equipe e preservar histórico | Global | ADM | — | DENY | CA-SEC-11, 16 · TEST-SEC-11/16, vínculo histórico preservado |
| `admin.teams.members.update` | Adicionar e remover membros | Global | ADM | — | DENY | CA-SEC-11, 18 · TEST-SEC-11/18, concorrência e ausência de privilégio automático |
| `admin.roles.read` | Consultar perfis e permissões da matriz inicial | Global | ADM | — | DENY | CA-SEC-12, 15 · TEST-SEC-12/15, seis códigos e fronteira administrativa |
| `admin.permissions.read` | Consultar catálogo administrativo | Global | ADM | — | DENY | CA-SEC-13, 15 · TEST-SEC-13/15, catálogo fechado |
| `admin.user-roles.read` | Consultar perfis de usuário | Global | ADM | — | DENY | CA-SEC-12, 15 · TEST-SEC-12/15, múltiplos perfis e leitura proibida |
| `admin.user-roles.update` | Substituir, associar ou remover perfis por usuário | Global | ADM | — | DENY | CA-SEC-12, 15, 18 · TEST-SEC-12/15/18, sem autopromoção |
| `admin.user-permissions.read` | Consultar concessões e restrições individuais | Global | ADM | — | DENY | CA-SEC-14, 15 · TEST-SEC-14/15, acesso negado |
| `admin.user-permissions.update` | Aplicar ou retirar uma concessão ou restrição | Global | ADM | — | DENY | CA-SEC-14, 15, 18 · TEST-SEC-14/15/18, restrição vence e delegação limitada |
| `admin.invitations.read` | Listar e abrir convites administrativos | Global | ADM | — | DENY | CA-SEC-02, 13 · TEST-SEC-02/13, redigir token e negar listagem ao delegado |
| `admin.invitations.issue` | Emitir convite | Global | ADM | ALLOW explícito para esta ação | DENY | CA-SEC-02, 14, 15 · TEST-SEC-02/14/15, delegado autorizado e sem perfis embutidos |
| `admin.invitations.resend` | Reenviar criando nova versão | Global | ADM | ALLOW explícito para esta ação | DENY | CA-SEC-03, 14, 20 · TEST-SEC-03/14/20, token anterior inválido |
| `admin.invitations.revoke` | Revogar convite | Global | ADM | ALLOW explícito para esta ação | DENY | CA-SEC-03, 14, 15 · TEST-SEC-03/14/15, revogação por ação específica |

Uma delegação de convite se refere à operação autorizada no escopo global desta etapa. Não agrega a permissão de leitura geral ou outra operação de convite. O ator delegado pode usar o identificador não credencial retornado pela emissão ou recebido por fluxo administrativo autorizado. A política para permitir listagem delegada por emissor fica pendente de aprovação específica se for necessária à usabilidade. [Contratos REST](AUTH_SECURITY_API_CONTRACTS.md)

## Proteções de integridade e elevação indevida

- Rotas de atribuição e alteração de permissões só aceitam chaves conhecidas do catálogo e fazem avaliação no backend. O DTO de cadastro, convite, usuário e equipe rejeita campos de papel, concessão, status ou identificador de ator fora das operações próprias de administração.
- A matriz inicial de sistema é semeada de forma revisada. Os endpoints de perfis e permissões exibem o catálogo. As alterações operacionais recaem sobre `UserRole` e `UserPermission`; mudanças na matriz de sistema exigem revisão técnica e autorização. Impedir permissões individuais de administração de autorização, fora das três de convite. A concessão de convite não inclui permissão de delegá-la.
- Proposta adicional: impedir que um administrador conceda para si um perfil ou privilégio ou remova a própria restrição, mesmo por uma atualização composta. Impedir mudança capaz de delegar direitos superiores aos que o ator efetivamente detém no recorte administrativo atual. Uma conta ADM não ganha, por essa associação, direitos exclusivos de QA de cenários, execuções ou ciclos. Funções QA/DEV conflitantes por projeto permanecem uma questão da etapa de autorização por projeto.
- DEC-SEC-06 impede desativar o último administrador ativo. RT-SEC-04 amplia a obrigação para retirada de perfil, alteração de permissão e imposição de restrição. Aplicar uma única trava consultiva transacional e validar ator e estado residual pelo mesmo motor. Uma mesma conta ADM ativa deve satisfazer as oito permissões essenciais listadas abaixo, segundo o motor e com precedência de DENY.
- Mudanças sensíveis incluem justificativa conforme o contrato, auditoria com antes/depois de estados autorizados e correlação. Concorrência entre atribuições, restrições e desativações deve ser testada com banco descartável. O bootstrap local fica fora do REST e do motor de concessão comum, com condições de existência e controle próprias.

Os vínculos `TEST-SEC-xx` correspondem aos critérios de mesmo número. [Plano de testes](AUTH_SECURITY_TEST_PLAN.md) · [Modelo de dados](AUTH_SECURITY_DATA_MODEL.md) · [Políticas](AUTH_SECURITY_POLICIES.md)

## Administração efetiva e emissão delegada — aprovação complementar

A mesma conta ADM ativa precisa manter: `admin.users.read`, `admin.users.reactivate`, `admin.roles.read`, `admin.permissions.read`, `admin.user-roles.read`, `admin.user-roles.update`, `admin.user-permissions.read` e `admin.user-permissions.update`. Verificar as oito autorizações efetivas após toda mutação que possa removê-las, sob trava consultiva transacional única. Nenhuma recuperação excepcional por bypass.

Emissor sem `admin.users.read` recebe exclusivamente o 202 uniforme aprovado. O diagnóstico detalhado e a identificação utilizável de convite exigem a autorização pertinente em fluxo separado.
