# Etapa 03 — Contratos REST propostos

**Atualização de 08/12/2026.** Para as operações de perfil e convite na versão atual, consulte o OpenAPI gerado e o contrato arquitetural. A lista abaixo registra a política da Etapa 03. [Política vigente](../02-business/PERMISSIONS.md) · [Transição](DECISION_LOG.md#transição-local-para-dois-perfis--08122026)


**Estado:** especificação documental candidata a revisão técnica e aprovação antes de modificar o backend, o OpenAPI executável ou os tipos gerados. O prefixo, o endpoint de saúde e o formato dos erros da fundação são preservados. [Contrato oficial](../04-architecture/API_CONTRACTS.md) · [Matriz de permissões](AUTH_SECURITY_PERMISSION_MATRIX.md) · [Políticas](AUTH_SECURITY_POLICIES.md)

## Origem e contratos entre camadas

```mermaid
flowchart LR
  B["Navegador · origem da aplicação"] -->|"HTTPS · /api/v1 · cookies de primeira parte · CSRF"| N["Next.js · interface e BFF"]
  N -->|"Salto interno autenticado · lista fechada de rotas"| A["NestJS · autenticação, autorização e regras"]
  A -->|"Prisma · transações e relógio de referência"| P[("PostgreSQL")]
  A -->|"Após a transação de negócio · entrega e estado separados"| E["Transporte de e-mail"]
```

- O navegador acessa a interface e a API na mesma origem lógica. O Next.js recebe somente rotas e métodos conhecidos e encaminha ao NestJS os cookies e cabeçalhos estritamente necessários. Seus componentes de servidor usam um cliente interno sem cache compartilhado. O BFF transfere os `Set-Cookie` da resposta individualmente, mantém redirecionamentos e destinos em lista permitida e transmite a resposta sem incluir informações internas.
- Usar origem pública configurada, comparada exatamente em mutações de navegador. O BFF descarta cabeçalhos de encaminhamento fornecidos pelo navegador. O NestJS confia na identificação de origem propagada pela fronteira configurada exclusivamente pelo salto autenticado. A validação de sessão e autorização fica no NestJS, inclusive em chamadas do Next. O método de autenticação do salto interno fica para revisão por ambiente.
- Cookie opaco `qa_session`: host-only, HttpOnly, Secure em HTTPS, SameSite=Lax e `Path=/` como proposta para leitura no Next quando necessário. Cookies internos e CSRF são detalhados nas políticas. A integração local em loopback usa configuração explícita de desenvolvimento. O token de sessão não integra o JSON, não aparece na URL e não se confunde com o UUID público da sessão.
- Nas operações inseguras, enviar `X-CSRF-Token` e validar origem exata e vínculo HMAC. Antes do login usa-se `qa_pre_auth`, produzido ou reaproveitado por `GET /auth/csrf`. Após login ou rotação de sessão, obter desafio vinculado à sessão atual. Cookies afetados são renovados ou apagados com os atributos e o caminho correspondentes. A leitura de desafio não altera entidades nem renova a sessão. Demais GET não consomem tokens, não criam sessão e não atualizam a atividade.
- O código deve impedir cache de respostas de identidade, sessão, administração e páginas sensíveis. Aplicar `Cache-Control: no-store`. Os links de e-mail usam fragmento, como proposta, removido da barra pelo cliente antes das chamadas POST. Tokens e novas senhas transitam somente em corpo JSON dos POST correspondentes. Nenhum endpoint público redireciona para destinos fornecidos por usuários.
- A origem lógica única reduz a necessidade de CORS com credenciais e expõe um contrato coerente. Uma alternativa com origens separadas exigiria nova decisão sobre CORS, cookies e topologia. A proposta não define hospedagem, implantação ou segregação física de ambientes.

## Convenções e tipos

As rotas nas tabelas são relativas a `/api/v1`. Identificadores públicos de recursos são UUID internos não secretos, validados como UUID. Datas são ISO 8601 em UTC. O ator vem exclusivamente da sessão. `204` não tem corpo. `200` e `201` usam JSON, salvo indicação. Objetos de entrada são fechados, com rejeição de propriedades desconhecidas. A aplicação utiliza DTOs dedicados, em vez de expor modelos do Prisma.

| Tipo | Contrato documental |
|---|---|
| `ApiErrorResponse` | Objeto obrigatório e fechado `{ code: string, message: string }`. Mensagens em PT-BR. Sem stack, eco de dados, motivo credencial ou nomes de infraestrutura. |
| `Page<T>` | `{ items: T[], nextCursor: string \| null }`. Parâmetros opcionais `limit` inteiro 1–100, padrão candidato 25, e `cursor` opaco compatível com a ordenação/filtros. Ordenação estável com UUID como desempate. |
| `CredentialsInput` | `{ email: string, password: string }`. E-mail válido e normalizado para comparação. Senha atual é verificada sem impor novamente a política de criação. Limite defensivo de entrada. |
| `TokenInput` | `{ token: string }`. Credencial opaca em representação textual canônica definida pela política dos tokens. Não incluir em URL, validações de erro, auditoria ou logs. |
| `AcceptInviteInput` | `{ token: string, displayName: string, password: string }`. E-mail vinculado ao token. Convite não seleciona perfis. |
| `ChangePasswordInput` | `{ currentPassword: string, newPassword: string }`. Senha atual deve corresponder. Nova senha segue a política aprovada. |
| `Session` | `{ id, createdAt, lastActivityAt, absoluteExpiresAt, idleExpiresAt, current, deviceLabel? }`. A marca `current` é calculada para a sessão da requisição. `deviceLabel`, se aprovado, é texto sintético e sanitizado, sem IP ou user-agent bruto. A data de inatividade é derivada e limitada pela expiração absoluta. Lista e representação padrão mostram somente sessões vigentes. |
| `CurrentUser` | `{ id, email, displayName, roleCodes: RoleCode[], capabilities: PermissionCode[] }`. Capacidades informativas do estado atual para apresentação. Cada operação recebe nova autorização no NestJS. |
| `UserSummary` | `{ id, email, displayName, status: 'ACTIVE' \| 'INACTIVE', createdAt, disabledAt: string \| null }`. Sem hashes, tokens ou sessões. |
| `Team` e `TeamMember` | Equipe `{ id, name, description: string \| null, createdAt, archivedAt: string \| null }`. Membro `{ userId, displayName, addedAt }`. Histórico de mudanças e autoria persistidos conforme o modelo, sem exposição irrestrita. |
| `Invitation` | `{ id, email, state, deliveryStatus, createdAt, expiresAt, closedAt: string \| null }`. Estados `PENDING, EXPIRED, CONSUMED, REVOKED, SUPERSEDED`. Entrega `PREPARING, SENT, FAILED, UNKNOWN`. Nunca inclui token, digest ou URL de aceite. |
| `RoleCode`, `Role` e `Permission` | Código em `ADM, LQA, QA, DEV, LD, VIS`. Perfil `{ code, label, permissionCodes: PermissionCode[] }`. Permissão `{ code, resource, operation, scope: 'GLOBAL', individuallyGrantable: boolean }`. Códigos do catálogo administrativo na matriz. |
| `UserRoles`, `UserPermission` | `{ roleCodes: RoleCode[] }`. Concessão/restrição `{ permissionCode, effect: 'ALLOW' \| 'DENY' }`. As representações são globais; escopo de projeto não integra os DTOs desta etapa. |
| `ReasonInput` | `{ reason: ReasonCode }`, com valor fechado e obrigatório. Códigos candidatos `ACCESS_REVIEW`, `ACCESS_RESTORED`, `SECURITY_RESPONSE`, `ROLE_CHANGE` e `TEAM_REORGANIZATION`. Aprovar a lista aplicável a cada operação no gate. Rejeitar valores fora da lista. O evento guarda somente o código, sem campo de texto livre. |
| Texto administrativo | Proposta para validação técnica: nome de exibição e nome de equipe 1–120 caracteres. Descrição 0–500 caracteres. Aplicar limites antes da gravação. Política de Unicode da senha é independente desses campos. |

Respostas comuns preservam a implementação da fundação. `400 BAD_REQUEST` para JSON malformado. `401 UNAUTHORIZED` para falha genérica de credencial ou ausência de sessão válida. `403 FORBIDDEN` para negação de permissão ou CSRF. `404 NOT_FOUND` para alvo indisponível após avaliação da política, inclusive alvo fora do conjunto próprio. `409 CONFLICT` para conflito de estado, atualização concorrente ou último administrador. `413 PAYLOAD_TOO_LARGE` para excesso de tamanho. `415 UNSUPPORTED_MEDIA_TYPE` para tipo/charset inválido nas rotas com corpo. `422 VALIDATION_FAILED` para DTO ou token inválido. `429 TOO_MANY_REQUESTS` é genérico e inclui `Retry-After` somente para limites publicamente apresentáveis. `503 SERVICE_UNAVAILABLE` é genérico e indica indisponibilidade funcional, sem afirmar falha de entrega específica para recuperação pública. `500 INTERNAL_ERROR` preserva a sanitização da fundação.

Como a fundação define mensagens genéricas por status, a interface pode explicar requisitos previamente, sem inferir o estado da conta ou o motivo interno. A orientação detalhada por campo é local e o backend permanece autoritativo. Qualquer ampliação futura do envelope precisa de revisão separada.

### Limites e leitura das tabelas

Todas as rotas têm validação de tamanho e tipos, e todas as rotas com corpo usam JSON UTF-8, salvo `DELETE` e ações explicitamente sem corpo. O código `PUB` significa sem sessão; `PRE` significa desafio CSRF anterior ao login ou ligado à sessão atual caso presente; `SESS` exige sessão vigente e acrescenta CSRF em mutações. O acesso público também pode ter limites internos sem sinalização da existência da conta. As rotas `SESS` incluem 401 e 403 mesmo quando a tabela só enumera as demais respostas de negócio. Em todas as tabelas, `SEC-xx` referencia `CA-SEC-xx` e o teste correspondente `TEST-SEC-xx`. `AUTH-01` referencia CA-AUTH-01 e TEST-SEC-AUTH. Auditoria `—` indica ausência de evento de sucesso específico; negações administrativas relevantes geram registro sanitizado.

| Regra | Limites propostos e aprovados |
|---|---|
| RP-BASE | Limites de corpo, tempo e concorrência da fronteira. Para novas rotas administrativas e leituras, nenhum limite numérico de negócio é aprovado. Candidato a medir no gate: 120 requisições por sessão/15 min para leituras administrativas e 60 mutações administrativas/ator/15 min como proteção ampla, sem substituir os limites específicos. |
| RP-CSRF | 60 por origem/15 min, candidato. |
| RP-LOGIN | Cinco falhas por conta em 15 min, aprovado. Trinta tentativas por origem em 15 min, candidato. A chave interna é uniforme para e-mails existentes e inexistentes. Uma conta limitada mantém 401 genérico. Origem limitada recebe 429 genérico. |
| RP-RESET | Três solicitações por conta em 60 min, aprovado. Quinze por origem em 60 min, candidato. Cota da conta é uma supressão interna e mantém 202. Origem limitada recebe 429 genérico. |
| RP-INVITE | Três reenvios por destinatário em 60 min, aprovado. Trinta emissões e reenvios somados por ator em 60 min, candidato. Cotas por ator contêm abuso administrativo e o destinatário é normalizado na contagem. |
| RP-TOKEN | Vinte tentativas por origem e contexto em 15 min, candidato. Compartilhar cota entre validação e consumo do mesmo fluxo, separar convite de recuperação. |
| RP-ACTIVITY | Até uma escrita eficaz por minuto/sessão proposta, sem estender sessão expirada. Limite do endpoint candidato de 60 chamadas por sessão/15 min. |

## Autenticação, sessões e senhas

| Método e caminho | Acesso e permissão | Parâmetros e corpo | Resposta e validação específica | Limite | Auditoria | Aceite e teste |
|---|---|---|---|---|---|---|
| GET `/auth/csrf` | PUB, política de mesma origem | — | 200 `{ csrfToken: string }`; `Set-Cookie: qa_pre_auth` somente quando necessário e sem sessão válida. Aceita `Origin` ausente nessa leitura e rejeita origem explicitamente divergente ou nula com 403. Sem leitura por CORS de terceiros. | RP-CSRF | — | SEC-19, 20 |
| POST `/auth/sessions` | PUB + PRE · `auth.public.login` | `CredentialsInput` | 201 `Session` e `Set-Cookie: qa_session`, invalidando o contexto CSRF pré-login. 401 uniforme para credencial inválida, conta inativa ou cota por conta. | RP-LOGIN | `identity.session.login` ou `identity.session.authentication_failed` | SEC-04, 06, 09, 19, 20 |
| GET `/auth/me` | SESS · `auth.self.read` | — | 200 `CurrentUser`. Sem privilégios por inferência. | RP-BASE | — | SEC-06, 12, 13, 14 |
| GET `/auth/sessions/current` | SESS · `auth.self.read` | — | 200 `Session` com `current: true`. | RP-BASE | — | SEC-06, 07 |
| GET `/auth/sessions` | SESS · `auth.self.sessions.read` | Cursor e limite | 200 `Page<Session>` do próprio usuário com indicação da sessão atual. | RP-BASE | — | SEC-06, 13 |
| POST `/auth/sessions/current/activity` | SESS · `auth.self.sessions.activity` | Sem corpo | 204. Atualização condicionada ao vencimento, atividade mais recente e status vigente. Respeita o teto absoluto. | RP-ACTIVITY | —; métrica técnica agregada `identity.session.activity` | SEC-06, 07, 18, 20 |
| DELETE `/auth/sessions/current` | SESS · `auth.self.sessions.revoke` | — | 204 e limpeza do cookie. Sessão inválida segue 401 genérico e a interface volta à autenticação. O cookie inválido expira ou é substituído no próximo login válido. | RP-BASE | `identity.session.logout` | SEC-06, 07, 19 |
| DELETE `/auth/sessions/{sessionId}` | SESS · `auth.self.sessions.revoke` | `sessionId`; sem corpo | 204 para sessão própria; limpar cookie se alvo atual. 404 para inexistente ou alheia. Repetição autorizada é idempotente enquanto o registro for reconhecível. | RP-BASE | `identity.session.self_revoked` | SEC-06, 07, 13, 18 |
| POST `/auth/password/change` | SESS · `auth.self.password.change` | `ChangePasswordInput` | 204 e novo cookie da sessão atual, com revogação das demais, como proposta. 422 para dados ou senha inválidos. Conflito concorrente 409. | RP-BASE; avaliar cota adicional de verificação da senha atual no gate | `identity.password.changed` | SEC-05, 07, 17, 18, 19 |
| POST `/auth/password-reset/requests` | PUB + PRE · `auth.public.password.recover` | `{ email: string }` | 202 `{ message: string }` com o mesmo texto e forma para conta existente, inexistente, inativa ou internamente limitada. Envio separado da resposta. | RP-RESET | `identity.password.recovery_requested`; `identity.notification.delivery_updated` quando houver entrega | AUTH-01, SEC-08, 09, 17, 20 |
| POST `/auth/password-reset/validate` | PUB + PRE · `auth.public.password.recover` | `TokenInput` | 204 para token vigente e utilizável. 422 uniforme para inválido, consumido, substituído, expirado ou conta não elegível. Validação não consome o token. | RP-TOKEN, contexto recuperação | — | SEC-08, 09, 20 |
| POST `/auth/password-reset/complete` | PUB + PRE · `auth.public.password.recover` | `{ token: string, newPassword: string }` | 204. Consome o token e revoga todas as sessões atomicamente. A API não inicia login. 422 uniforme para token indisponível ou dados inválidos; reapresentação não duplica efeito. | RP-TOKEN, contexto recuperação | `identity.password.reset` | AUTH-01, SEC-07, 08, 09, 17, 18 |

## Convites

| Método e caminho | Acesso e permissão | Parâmetros e corpo | Resposta e validação específica | Limite | Auditoria | Aceite e teste |
|---|---|---|---|---|---|---|
| GET `/auth/invitations` | SESS · `admin.invitations.read` | Cursor, limite e `state?` enum | 200 `Page<Invitation>`. Estado expirado pode ser derivado na leitura, sem alterar a entidade. | RP-BASE | — | SEC-02, 13, 15, 17 |
| GET `/auth/invitations/{invitationId}` | SESS · `admin.invitations.read` | `invitationId` | 200 `Invitation`; 404 se indisponível. | RP-BASE | — | SEC-02, 13, 15, 17 |
| POST `/auth/invitations` | SESS · `admin.invitations.issue` | `{ email: string }` | Com `admin.users.read`: 201 `Invitation` persistido ou 409 genérico para conta cadastrada ou convite vigente. Sem `admin.users.read`: 202 `{ message: string }` uniforme com a mensagem aprovada. Sem restrição de domínio. | RP-INVITE, cota de ator | `identity.invitation.issued`; `identity.notification.delivery_updated` quando houver entrega | AUTH-01, SEC-02, 03, 15, 16, 20 |
| POST `/auth/invitations/{invitationId}/resend` | SESS · `admin.invitations.resend` | `invitationId`; sem corpo | 201 `Invitation` de nova versão com novo identificador. Invalida a anterior antes do envio. 404 se indisponível, 409 se consumido, revogado, substituído ou vencido; uma nova emissão após vencimento é a proposta. | RP-INVITE, cotas de destinatário e ator | `identity.invitation.resent`; `identity.notification.delivery_updated` quando houver entrega | SEC-03, 14, 15, 18, 20 |
| POST `/auth/invitations/{invitationId}/revoke` | SESS · `admin.invitations.revoke` | `invitationId`; sem corpo | 204. Repetição de revogação é idempotente. 404 se indisponível; 409 se já consumido, expirado ou substituído. | RP-BASE | `identity.invitation.revoked` | SEC-03, 14, 15, 18 |
| POST `/auth/invitations/validate` | PUB + PRE · `auth.public.invitation.validate` | `TokenInput` | 204 para utilizável. 422 uniforme para indisponível. Sem eco de e-mail ou de estado do usuário. | RP-TOKEN, contexto convite | — | AUTH-01, SEC-02, 03, 09, 20 |
| POST `/auth/invitations/accept` | PUB + PRE · `auth.public.invitation.accept` | `AcceptInviteInput` | 204. Cria a identidade e consome o convite na mesma transação; sem sessão criada implicitamente. 422 uniforme para convite indisponível ou dados inválidos. | RP-TOKEN, contexto convite | `identity.invitation.accepted` | AUTH-01, SEC-02, 03, 05, 09, 16, 18 |

O status de entrega acompanha a versão do convite. Falhas no transporte não reativam uma credencial anterior, não desfazem a invalidação e não inserem detalhes do provedor na resposta pública. O limite de reenvio tem precedência sobre nova entrega para o mesmo fluxo. A distinção entre estado da credencial e estado da entrega é requisito do modelo. [Fluxos](AUTH_SECURITY_FLOWS.md) · [Dados](AUTH_SECURITY_DATA_MODEL.md)

A aprovação complementar encerrou a escolha de semântica para ator sem leitura. A resposta uniforme abaixo é o contrato vigente.

## Usuários e equipes

| Método e caminho | Acesso e permissão | Parâmetros e corpo | Resposta e validação específica | Limite | Auditoria | Aceite e teste |
|---|---|---|---|---|---|---|
| GET `/users` | SESS · `admin.users.read` | Cursor, limite, `status?` | 200 `Page<UserSummary>`. Consultas por estado seguem lista fechada. | RP-BASE | — | SEC-10, 13, 15, 17 |
| GET `/users/{userId}` | SESS · `admin.users.read` | `userId` | 200 `UserSummary`; 404 se indisponível. | RP-BASE | — | SEC-10, 13, 15 |
| PATCH `/users/{userId}` | SESS · `admin.users.update` | `userId`; `{ displayName: string }` | 200 `UserSummary`. O DTO rejeita e-mail, status e papéis. Status e papéis têm ações próprias. 404 se indisponível. | RP-BASE | `identity.user.updated` | SEC-15, 16, 17 |
| POST `/users/{userId}/deactivate` | SESS · `admin.users.deactivate` | `userId`; `ReasonInput` | 204. Desativação e revogação de todas as sessões na mesma tx. 409 se implicar desativar o último ADM ativo. 404 se indisponível. | RP-BASE | `identity.user.deactivated` | AUTH-01, SEC-07, 10, 15, 16, 18 |
| POST `/users/{userId}/reactivate` | SESS · `admin.users.reactivate` | `userId`; `ReasonInput` | 204. Sessões e tokens invalidados continuam invalidados. 404 se indisponível. Operação repetida não duplica evento. | RP-BASE | `identity.user.reactivated` | SEC-10, 15, 16, 18 |
| POST `/users/{userId}/sessions/revoke-all` | SESS · `admin.sessions.revoke` | `userId`; `ReasonInput` | 204. Encerra sessões vigentes do alvo sem devolver identificadores ou oferecer listagem administrativa. Limpa o cookie se a sessão da própria requisição estiver entre as revogadas. 404 se indisponível. | RP-BASE | `identity.session.admin_revoked` | SEC-07, 15, 16, 18 |
| GET `/teams` | SESS · `admin.teams.read` | Cursor, limite e `status?`: `ACTIVE` ou `ARCHIVED` | 200 `Page<Team>`; padrão consultar ativas. | RP-BASE | — | SEC-11, 13, 15 |
| GET `/teams/{teamId}` | SESS · `admin.teams.read` | `teamId` | 200 `Team`; 404 se indisponível. | RP-BASE | — | SEC-11, 13, 15 |
| POST `/teams` | SESS · `admin.teams.create` | `{ name: string, description?: string }` | 201 `Team`; 409 para colisão de nome normalizado entre equipes ativas. Sem perfis ou projetos no corpo. | RP-BASE | `identity.team.created` | SEC-11, 15, 16, 18 |
| PATCH `/teams/{teamId}` | SESS · `admin.teams.update` | `teamId`; `{ name?: string, description?: string \| null }` | 200 `Team`; ao menos um campo. 404 se indisponível. 409 para equipe arquivada ou colisão de nome entre equipes ativas. | RP-BASE | `identity.team.updated` | SEC-11, 15, 16 |
| POST `/teams/{teamId}/archive` | SESS · `admin.teams.archive` | `teamId`; `ReasonInput` | 204. Preserva histórico; repetição sem novo efeito. 404 se indisponível. | RP-BASE | `identity.team.archived` | SEC-11, 15, 16, 18 |
| GET `/teams/{teamId}/members` | SESS · `admin.teams.read` | `teamId`, cursor e limite | 200 `Page<TeamMember>` dos vínculos atuais. 404 se indisponível. | RP-BASE | — | SEC-11, 13, 15 |
| PUT `/teams/{teamId}/members/{userId}` | SESS · `admin.teams.members.update` | `teamId`, `userId`; sem corpo | 204; repetir não duplica associação. 404 para recurso indisponível; 409 em equipe arquivada ou conta inativa. Associação não concede privilégio. | RP-BASE | `identity.team.member_added` | SEC-11, 15, 16, 18 |
| DELETE `/teams/{teamId}/members/{userId}` | SESS · `admin.teams.members.update` | `teamId`, `userId`; sem corpo | 204 para retirada ou repetição autorizada. Preserva o vínculo histórico. 404 para recursos indisponíveis; 409 para mudança em equipe arquivada. | RP-BASE | `identity.team.member_removed` | SEC-11, 15, 16, 18 |

## Perfis, permissões e restrições

| Método e caminho | Acesso e permissão | Parâmetros e corpo | Resposta e validação específica | Limite | Auditoria | Aceite e teste |
|---|---|---|---|---|---|---|
| GET `/roles` | SESS · `admin.roles.read` | — | 200 `{ items: Role[] }` com os seis perfis. | RP-BASE | — | SEC-12, 13, 15 |
| GET `/roles/{roleCode}` | SESS · `admin.roles.read` | `roleCode` | 200 `Role`; 404 para código indisponível. | RP-BASE | — | SEC-12, 13, 15 |
| GET `/permissions` | SESS · `admin.permissions.read` | — | 200 `{ items: Permission[] }` com o catálogo administrativo. | RP-BASE | — | SEC-13, 14, 15 |
| GET `/users/{userId}/roles` | SESS · `admin.user-roles.read` | `userId` | 200 `UserRoles`; 404 se indisponível. | RP-BASE | — | SEC-12, 15 |
| PUT `/users/{userId}/roles` | SESS · `admin.user-roles.update` | `userId`; `{ roleCodes: RoleCode[], expectedRoleCodes: RoleCode[], reason: ReasonCode }` | 204. Substituição de conjunto sem duplicatas. Validar concorrência pelo conjunto anterior esperado e reavaliar autoridade. 404 se indisponível. 409 para estado concorrente ou proteção da última administração efetiva (RT-SEC-04). Alteração proibida por política é 403. | RP-BASE | `identity.authorization.user_roles_changed` | SEC-12, 13, 15, 16, 18 |
| GET `/users/{userId}/permissions` | SESS · `admin.user-permissions.read` | `userId` | 200 `{ items: UserPermission[] }` com concessões e restrições individuais do alvo. 404 se indisponível. | RP-BASE | — | SEC-13, 14, 15 |
| PUT `/users/{userId}/permissions/{permissionCode}` | SESS · `admin.user-permissions.update` | `userId`, `permissionCode`; `{ effect: 'ALLOW' \| 'DENY' \| 'NONE', expectedEffect: 'ALLOW' \| 'DENY' \| 'NONE', reason: ReasonCode }` | 204. `NONE` remove a configuração efetiva e preserva histórico. Validar contra o catálogo, escopo, combinação permitida e valor esperado. 404 para alvo indisponível; 409 para divergência concorrente ou proteção da última administração efetiva (RT-SEC-04). Alteração proibida por política é 403. | RP-BASE | `identity.authorization.user_permission_changed` | SEC-13, 14, 15, 16, 18 |

Nenhum endpoint cria perfis de sistema, altera `RolePermission`, administra projetos ou consulta a auditoria geral. O bootstrap administrativo é comando local. As restrições aceitas por catálogo e os limites ao delegar aplicam-se antes de uma alteração e novamente no contexto transacional. [Matriz granular](AUTH_SECURITY_PERMISSION_MATRIX.md)

## Proposta de atualização do OpenAPI

O documento executável gerado pelo NestJS deverá preservar a tag e o path da saúde e adicionar as tags `Authentication`, `Sessions`, `Invitations`, `Passwords`, `Users`, `Teams`, `Roles` e `Permissions`. Cada linha da especificação resulta em operação com `operationId` estável, DTO de entrada/saída referenciado, parâmetros de path e query, estados HTTP e exemplos sintéticos. Usar `additionalProperties: false` nos DTOs fechados e apontar erros para `ApiErrorResponse` existente. Aplicar `writeOnly` em campos de senha/token, excluindo valores de exemplo, e separar exemplos sintéticos de respostas sem credenciais. A declaração de `security` precisa modelar a conjunção cookie + desafio para mutações e também os contextos públicos com desafio. [OpenAPI no NestJS](https://docs.nestjs.com/openapi/security) · [Guia de proteção CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)

Recorte ilustrativo da proposta, sem gerar arquivo de contrato nesta sessão. Cada linha das tabelas acima fornece a especificação dos paths restantes.

```yaml
components:
  securitySchemes:
    SessionCookie:
      type: apiKey
      in: cookie
      name: qa_session
    PreAuthCookie:
      type: apiKey
      in: cookie
      name: qa_pre_auth
    CsrfHeader:
      type: apiKey
      in: header
      name: X-CSRF-Token
paths:
  /api/v1/auth/sessions/current:
    get:
      operationId: getCurrentSession
      tags: [Sessions]
      security:
        - SessionCookie: []
      responses:
        '200':
          description: Sessão atual
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Session' }
        '401':
          description: Autenticação necessária
          content:
            application/json:
              schema: { $ref: '#/components/schemas/ApiErrorResponse' }
    delete:
      operationId: endCurrentSession
      tags: [Sessions]
      security:
        - SessionCookie: []
          CsrfHeader: []
      responses:
        '204':
          description: Sessão encerrada
          headers:
            Set-Cookie:
              schema: { type: string }
        '401':
          description: Autenticação necessária
          content:
            application/json:
              schema: { $ref: '#/components/schemas/ApiErrorResponse' }
        '403':
          description: Acesso negado
          content:
            application/json:
              schema: { $ref: '#/components/schemas/ApiErrorResponse' }
  /api/v1/auth/password-reset/requests:
    post:
      operationId: requestPasswordReset
      tags: [Passwords]
      security:
        - PreAuthCookie: []
          CsrfHeader: []
        - SessionCookie: []
          CsrfHeader: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [email]
              additionalProperties: false
              properties:
                email: { type: string, format: email }
      responses:
        '202':
          description: Solicitação recebida
          content:
            application/json:
              schema:
                type: object
                required: [message]
                additionalProperties: false
                properties:
                  message: { type: string }
        '403':
          description: Acesso negado
          content:
            application/json:
              schema: { $ref: '#/components/schemas/ApiErrorResponse' }
```

Testar aderência da especificação aos controllers, envelope preservado e ausência de segredos e dados internos no documento gerado antes do gate. A exposição da documentação permanece restrita à política já aprovada. Regenerar tipos de `packages/contracts` apenas na implementação autorizada. [CA-SEC-22](AUTH_SECURITY_ACCEPTANCE_CRITERIA.md) · [Plano de testes](AUTH_SECURITY_TEST_PLAN.md)

## Resposta delegada aprovada — GATE-SEC-02

O POST de emissão retorna 202 e exatamente a mensagem pública de domínio “Solicitação de convite recebida. Caso o destinatário esteja elegível, o convite será processado conforme as regras da plataforma.” quando não houver `admin.users.read`. Corpo fechado com `message`, sem ID, `Location`, status do transporte ou metadados variáveis por estado cadastral. O OpenAPI deve declarar 202 com esse DTO, além do 201 e 409 reservados ao fluxo com leitura autorizada. Limites, 400/401/403/415/422 e política de indisponibilidade não codificam elegibilidade.
