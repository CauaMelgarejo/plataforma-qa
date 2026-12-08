# Etapa 03 — Políticas de segurança propostas

**Atualização de 08/12/2026.** A última conta QA ativa e a decisão por perfil vigente substituem as regras de administração e delegação descritas abaixo. Os controles independentes de identidade e segurança foram preservados. [Política vigente](../02-business/PERMISSIONS.md) · [Transição](DECISION_LOG.md#transição-local-para-dois-perfis--08122026)


As regras numeradas estão consolidadas nas [decisões aprovadas](AUTH_SECURITY_APPROVED_DECISIONS.md). As escolhas de implementação e os valores complementares abaixo dependem de revisão final.

## Fronteira web e transporte

```mermaid
flowchart LR
  N[Navegador] -->|HTTPS na origem lógica da aplicação| W[Next.js e BFF com rotas explícitas]
  W -->|Canal interno autorizado e metadados filtrados| A[NestJS API REST e políticas]
  A -->|Prisma e transações| D[(PostgreSQL)]
  A -->|Após commit| M[Transporte de e-mail]
  O[Operador autorizado] -->|Comando local controlado| A
```

- **Next.js** serve as telas, encaminha as rotas versionadas aprovadas e repassa cookies apenas para operações de identidade aplicáveis. Mantém destino interno fixo, sem encaminhamento arbitrário de URL. SSR usa contexto por requisição e `no-store`. Nas mutações web, o BFF valida o `Origin` realmente recebido e rejeita valor ausente, `null` ou diferente da origem pública configurada. Encaminha o valor observado após validação pelo salto autenticado. Metadados de IP e identidade vindos do cliente são reconstruídos ou descartados. O BFF preserva a resposta de cookie autorizada pelo Nest, com tratamento específico de múltiplos `Set-Cookie`.
- **NestJS** detém autenticação, autorização, CSRF, validação, limitação, regras de negócio e auditoria. Confia em metadados de origem somente do salto interno autorizado. Proposta a revisar: transporte autenticado entre serviços com atestação de solicitação vinculada à finalidade, origem observada, método, caminho, corpo e janela curta de validade. Deduplicar identificadores de atestação nas operações sensíveis. Distinguir explicitamente leituras SSR de mutações web. A configuração por ambiente, a fronteira de confiança dos proxies, a proteção contra reapresentação e a custódia das credenciais pertencem a DEC-SEC-30.
- **PostgreSQL** aplica integridade e persistência transacional. Credenciais de execução, migrations e bootstrap têm escopos distintos. Sem Redis nesta proposta.
- **Origem única lógica:** reduz exposição a CORS com credenciais e simplifica cookies. A alternativa de origens web/API separadas exige contrato explícito para cookies, CORS e CSRF. A proposta preserva CORS fechado por padrão e deixa roteamento físico, TLS, hospedagem e separação de ambientes para as aprovações próprias.

## Sessões e autorização

- Credencial opaca gerada por CSPRNG com 32 bytes, codificação base64url e digests HMAC-SHA-256 separados por finalidade, com identificação da versão de chave. O PostgreSQL guarda o digest e metadados. O UUID público da sessão identifica o registro e não autentica. Chaves fora do repositório e sem registro em logs. Uma versão anterior de chave pode ser reconhecida por janela limitada enquanto houver credenciais válidas. Comprometimento de chave exige revogação das credenciais correspondentes.
- Cookie candidato `qa_session`, host-only, `Path=/`, `HttpOnly`, `SameSite=Lax`, `Secure` em HTTPS. Tempo do cookie nunca supera o vencimento absoluto de 12 horas. O servidor também impõe 60 minutos sem atividade, inclusive quando o navegador ainda possui o cookie. HTTP sem `Secure` somente em loopback explicitamente configurado para desenvolvimento/teste. Encerramento limpa o cookie com os mesmos atributos de escopo.
- Para mutações, inclusive login e recuperação, validar origem exata e `X-CSRF-Token`. `GET /api/v1/auth/csrf` fornece desafio sem cache, sob política de consulta da própria aplicação, e pode emitir `qa_pre_auth` host-only, HttpOnly, SameSite=Lax e Secure em HTTPS. Navegação externa não substitui cookie ou desafio vigente. Desafio autenticado vinculado à sessão e desafio pré-login vinculado ao cookie aleatório de pré-autenticação, ambos assinados com MAC próprio. Proposta de TTL de 15 minutos e rotação no login/logout ou troca de sessão. Conferir MAC, finalidade, vínculo e validade no Nest. Nenhuma mutação de negócio por GET.
- Proposta para XSS. Renderizar entradas como texto escapado, evitar HTML não confiável e terceiros nas rotas sensíveis e validar CSP em SSR e navegação. Um script na mesma origem pode induzir mutações mesmo quando o cookie é HttpOnly. Testar origem divergente com desafio válido e confirmar ausência de gravação.
- Cada operação protegida resolve sujeito ativo, sessão válida, escopo e estado atual de permissões. Nenhum papel ou concessão vindo do cliente. Negação por padrão e restrição explícita prioritária. Sem cache de permissões entre requisições. Mutações concorrentes revalidam autoridade na transação. O commit da revogação define o limite para novas autorizações, e eventos de leitura já concluídos não podem ser recolhidos.
- Proposta após convite. Conta ativa sem perfil atribuído usa login e serviços próprios de identidade, como senha e sessões, sem autorização funcional ou administrativa automática.
- Identificadores em links de convite e recuperação são segredos de uso único. Proposta de URL com segredo no fragmento, leitura transitória na tela, limpeza do fragmento e validação por POST. Sem armazenamento em localStorage ou renderização em HTML. Aplicar `Referrer-Policy: no-referrer`, `Cache-Control: no-store` e ausência de terceiros nas telas sensíveis. Avaliar compatibilidade dos clientes de e-mail antes do gate de homologação.

## Senhas

| Tema | Critério de implementação candidato |
|---|---|
| Validação | Backend como autoridade. NFC e contagem de pontos de código após normalização, rejeitando Unicode inválido. Entre 8 e 128, com ao menos uma letra maiúscula Unicode (`Lu`), um dígito decimal (`Nd`) e um símbolo ou pontuação (`S` ou `P`). Espaços preservados e não contam como símbolo. Recusar caracteres de controle e limitar bytes antes da normalização, sem cortar nem transformar caixa. Aplicar o mesmo caminho em criação e verificação, inclusive CLI. Adotar esta regra Unicode como escolha técnica do gate. |
| Bloqueio | Base local versionada de senhas comuns/comprometidas, com proveniência, licença, verificação de integridade, atualização por rotina autorizada e comparação do segredo completo exclusivamente em memória local. Fonte aprovada: cópia versionada oficial do Pwned Passwords ou base interna equivalente expressamente autorizada. O uso é offline. Sem transmissão da senha completa, prefixo ou hash a serviços externos nesta proposta. |
| Falhas | Se a base estiver indisponível, recusar criação, alteração e redefinição com erro temporário sanitizado. Login verifica credenciais existentes sem depender do corpus e mantém a resposta uniforme para conta ausente, inativa ou inválida. Login não exige troca periódica. |
| Hash | Argon2id v1.3 candidato, memória 64 MiB, três passagens, paralelismo quatro, salt aleatório de 16 bytes e saída de 32 bytes em formato PHC. Medir no runtime Node suportado e no orçamento efetivo de CPU/memória, com concorrência limitada e fila com capacidade explícita. Qualquer ajuste precisa de evidência e revisão. [RFC 9106](https://www.rfc-editor.org/rfc/rfc9106.html#section-4) |
| Evolução | Armazenar parâmetros e versão no hash. Após autenticação bem-sucedida, recalcular com a política vigente quando o registro estiver abaixo do alvo, usando atualização condicional no hash observado para evitar sobrescrever troca concorrente. Para usuários que não voltarem, manter compatibilidade de verificação até decisão de segurança específica. |
| Feedback | Antes do envio, indicar no campo os requisitos observáveis em PT-BR, por exemplo “Use de 8 a 128 caracteres”. No servidor, usar envelope de código e mensagem sanitizados. Em recusa sem detalhe estruturado, orientar revisão dos requisitos e escolha de outra senha sem apresentar um motivo não confirmado. Falha de corpus tem mensagem de indisponibilidade. Login usa mensagem única para credencial recusada. Nenhuma mensagem inclui a senha informada. |
| Testes | Limites 7/8/128/129, classes Unicode, forma canônica, valores proibidos, corpus ausente e senha bloqueada. Confirmar verificação da senha válida, hash sem texto claro, upgrade de parâmetros e ausência de regressão em troca concorrente. TEST-SEC-04, 05, 08, 09 e 18. |

**Risco residual:** senhas de oito caracteres usadas como fator único têm resistência inferior à recomendação externa para esse cenário. O NIST também recomenda evitar regras de composição. A política aprovada permanece. Argon2id, bloqueio de senhas comprometidas, limitação e sessões revogáveis reduzem parte do risco. O risco de comprometimento de senha segue para avaliação na homologação. 2FA permanece fora da etapa. [NIST SP 800-63B-4, seção de senhas](https://pages.nist.gov/800-63-4/sp800-63b.html#passwords)

## Limitação de tentativas

| Regra | Contador | Janela | Limite | Origem da decisão e resposta |
|---|---|---|---|---|
| RP-LOGIN | Conta normalizada, existente ou não | 15 min | 5 falhas | Aprovado. Bloqueio interno mantém resposta 401 genérica. |
| RP-LOGIN | Origem confiável | 15 min | 30 tentativas | Proposto. HTTP 429 com `Retry-After`. |
| RP-RESET | Conta normalizada, existente ou não | 60 min | 3 solicitações | Aprovado. Resposta genérica 202 inclusive quando há limitação interna. |
| RP-RESET | Origem confiável | 60 min | 15 solicitações | Proposto. HTTP 429 sem informação de conta. |
| RP-INVITE | Destinatário normalizado | 60 min | 3 reenvios | Aprovado. Resposta 429 em rota administrativa protegida. |
| RP-INVITE | Ator autenticado | 60 min | 30 envios/reenvios | Proposto. Resposta 429. |
| RP-TOKEN | Origem confiável e contexto convite ou recuperação | 15 min | 20 validações/consumos por contexto | Valores propostos. Limitar mesmo quando o token não corresponde a registro. |
| RP-CSRF | Origem confiável | 15 min | 60 emissões | Proposto. HTTP 429. |
| RP-ACTIVITY | Sessão | 15 min | 60 chamadas | Proposto. Renovação efetiva no máximo uma vez por minuto. |

Configurar janelas e limites com validação de faixa no startup. Contadores com chaves HMAC por dimensão, sem e-mail/IP bruto e com expiração. Proposta de janela deslizante atômica em PostgreSQL. No login, reservar vaga por identificador real ou fictício antes do hash e calcular capacidade como falhas recentes mais reservas vivas. Finalizar a reserva uma vez, liberando-a após sucesso e contabilizando a falha após resultado negativo. Resultado atrasado após expiração da reserva não cria sessão. Definir a duração da reserva acima do tempo máximo admitido da operação e medir o orçamento global de KDF. Definir confiança de proxy e agrupamento IPv6 antes da homologação. Falha do limitador bloqueia operações públicas protegidas com resposta temporária genérica. Manter observabilidade agregada para separar indisponibilidade de limite efetivo.

## Auditoria de identidade

**Registro comum:** UUID do evento, data/hora UTC, identificador da ação, ator usuário/operador/sistema/anônimo conforme o fluxo, tipo e UUID do recurso quando disponível, resultado, identificador de correlação gerado na fronteira e metadados permitidos por evento. O ator é resolvido no servidor. Em comando local, usar identidade autenticada no ambiente operacional e o destino verificado. `SUCCEEDED`, `REJECTED` e `FAILED` são os resultados candidatos. Motivos de auditoria usam códigos fechados, sem copiar justificativa livre.

| Eventos candidatos | Ator e recurso | Metadados permitidos |
|---|---|---|
| `identity.bootstrap.admin_created` | Operador para usuário | Ambiente lógico, mecanismo de bootstrap e referência interna sanitizada do operador, vinculada à identidade operacional autenticada. |
| `identity.session.login`, `identity.session.authentication_failed`, `identity.session.logout`, `identity.session.self_revoked`, `identity.session.admin_revoked` | Sujeito ou administrador para sessão; anônimo em falha | Motivo categórico, UUID de registro e quantidade de sessões revogadas. Falha pública usa classe genérica. |
| `identity.invitation.issued`, `identity.invitation.resent`, `identity.invitation.revoked`, `identity.invitation.accepted` | Ator autorizado ou convidado para convite | UUID do convite substituído, transição e código de resultado. |
| `identity.password.recovery_requested`, `identity.password.reset`, `identity.password.changed` | Solicitante, sujeito ou sistema para usuário | Motivo e quantidade de sessões revogadas. Para solicitação pública sem conta, sem UUID de usuário e mesma classe pública. |
| `identity.user.updated`, `identity.user.deactivated`, `identity.user.reactivated` | Administrador para usuário | Campos afetados por nome e mudança de estado anterior/posterior. Sem e-mail anterior ou novo em log geral. |
| `identity.team.created`, `identity.team.updated`, `identity.team.archived`, `identity.team.member_added`, `identity.team.member_removed` | Administrador para equipe | UUID de membro, transição e campos afetados. |
| `identity.authorization.user_roles_changed`, `identity.authorization.user_permission_changed`, `identity.authorization.access_denied` | Administrador ou sujeito para usuário/operação | Códigos de perfil e de permissão, concessão/restrição anterior e posterior, escopo e motivo categórico. |
| `identity.notification.delivery_updated` | Sistema para convite/reset | Categoria do transporte, estado e código sanitizado. |
| `identity.security.rate_limited`, `identity.session.activity` | Sistema para dimensão técnica | Métricas agregadas e categorias. Sem gravação de atividade no AuditLog por padrão. |

Persistir sucesso de alteração sensível e seu evento na mesma transação. Falhas e negações relevantes são registradas fora da transação revertida, com proteção contra excesso de volume. Sem senha, hash de senha, material criptográfico, token, cookie, segredo, link de ação, cabeçalho bruto ou corpo HTTP. Acesso somente aos papéis técnicos autorizados por ambiente, com armazenamento append-only e credenciais de execução sem update/delete para auditoria. Nenhuma consulta geral pela aplicação nesta etapa. Retenção e descarte definitivos aguardam aprovação.

## Avaliação de aquisição do corpus — 04/12/2026

O fornecedor documenta bilhões de senhas e distribuição como texto `HASH:COUNT` ou 1.048.576 faixas. Estimativa de planejamento, não telemetria do corpus: entre 1 e 3 bilhões de registros distintos, a aproximadamente 44–50 bytes em texto, representam 44–150 GB sem compressão; concatenar originais, índice e staging pode exigir mais de 100 GB. Índice aprovado para implementação local: SHA-1 somente para localizar hashes de corpus, com arquivo externo ordenado, manifesto versionado e SHA-256 da integridade, leitura por posição ou faixas, orçamento de memória limitado e troca atômica de versões. Argon2id segue como armazenamento de credencial. Avaliar termos oficiais e registrar versão, origem, licenciamento aplicável e checksum do artefato real antes do uso. Atualizações trocam cópia validada, sem transmitir entrada do usuário. Medir latência da consulta, memória e armazenamento no ambiente autorizado. **A aquisição integral não está liberada pelo gate; solicitar autorização específica e destino com capacidade comprovada.** Somente corpus fictício em automação. [Formato e fonte oficial](https://haveibeenpwned.com/cli) · [Termos](https://haveibeenpwned.com/TermsOfUse)
