# Etapa 03 — Revisão técnica do detalhamento

**Data:** 04/12/2026  
**Parecer:** pacote apto à deliberação técnica, com fechamento de DEC-SEC-30 e autorização de implementação pendentes. Revisão documental, sem integração, migration, teste de aplicação ou teste assistivo executado.

## Revisões independentes realizadas

| Especialidade | Resultado documental | Consolidação |
|---|---|---|
| PostgreSQL e Prisma | Revisou relações, tabelas candidatas, DDL, expiração sob lock, versão de chave de digest e reserva concorrente de login. | Modelo explicita versão de chave, reserva com prazo e regra de escrita atômica; relógio real após aquisição dos bloqueios. Aprovação física e validação futura em banco descartável pendentes. |
| Arquitetura e NestJS | Cruzou modelo, políticas, fluxos e contratos. Apontou enumeração divergente de resultados de auditoria, escopo da lista de sessões, segurança de erros administrativos e possível inferência de existência por convidador delegado. | Padronizados os resultados de auditoria e a consulta de sessões próprias vigentes. O contrato conserva o envelope da fundação. Minimização de resposta administrativa e prevenção de elevação seguem na revisão final. |
| Segurança defensiva | Revisou fronteira BFF–Nest, CSRF, privacidade sob saturação, reservas do limitador, relógio pós-bloqueio, rotação HMAC e bootstrap. | Políticas exigem origem realmente observada, atestação de salto candidato, controle de reapresentação e reservas. Capacidade do transporte é avaliada uniformemente. As escolhas do canal, rotação e parâmetros operacionais seguem para aprovação. |
| Frontend, UX/UI e QA | Confirmou por inspeção 12 telas, 24 critérios complementares mais CA-AUTH-01 e os grupos de verificação. Identificou pontos de integração de origem, privacidade, sessão ativa sem perfil e foco nas telas sensíveis. | Proposta registra o autoatendimento mínimo, validação da origem real, medição de privacidade e controles XSS. A conformidade assistiva dependerá de execução futura, preservando a condição registrada no CA-DS-05. |
| Documentação e integração | Conciliou as 30 decisões com a baseline, vinculou critérios ao backlog e manteve separadas aprovações humanas e evidências técnicas. | Plano inicial e relatórios históricos preservados. Arquivos executáveis ficaram fora da entrega. |

Cada revisão acima verifica especificações, relações e responsabilidades. A aplicação das regras no runtime será comprovada no futuro pelos testes, pela revisão de segurança e pela homologação autorizados.

## Decisões técnicas para aprovação final

| ID | Decisão pendente | Proposta e evidência para decidir |
|---|---|---|
| RT-SEC-01 | Origem lógica, autenticação interna, proxy e CSRF | Aprovar Next como BFF com rota explícita, checagem da origem observada, atestação autenticada e separação de SSR. Especificar proxy confiável, chaves, mecanismos de frescor e deduplicação, CSP, cookies, rotas cacheáveis e fronteira local/HTTPS. Provar que uma origem divergente falha mesmo com desafio válido. |
| RT-SEC-02 | Unicode, parâmetros Argon2id e corpus | Confirmar NFC, classes e contagem, implementação Argon2id, versão do corpus e capacidade de hardware. Medir concorrência e estabilidade. Manter os valores de política aprovados. |
| RT-SEC-03 | Modelagem de e-mail e integridade | Aprovar a forma de implementar comparação de e-mail sem distinção de caixa, o tratamento de Unicode/domínio internacionalizado, os limites e a validação. Decidir unicidade de nome entre equipes ativas. Revisar schema/DDL, catálogo de perfis, FKs e índices, relógio do banco pós-lock, ordens de bloqueio, idempotência e cenários de rollback transacional. |
| RT-SEC-04 | Último ADM e recuperação operacional | Preservar a proibição de desativar o último ADM ativo. Aprovar extensão para retirada de perfil/restrição com perda de administração efetiva, critério de operações essenciais, autoridade no bootstrap, identidade autenticada do operador e procedimento de recuperação excepcional. |
| RT-SEC-05 | Autoridade granular | Validar códigos e operações na matriz aprovada, fronteira de delegação de convite, efeito imediato, conta ativa sem perfil com autoatendimento mínimo e quem pode revogar todas as sessões de terceiro. Definir como reduzir a inferência de existência para delegado sem leitura de usuários, preservando diagnóstico suficiente. |
| RT-SEC-06 | Política de atividade e alteração de senha | Confirmar eventos que renovam sessão, janela de persistência, política de limpeza de sessões expiradas e rotação da sessão atual ao alterar senha autenticada. O reset continua revogando todas, conforme decisão aprovada. |
| RT-SEC-07 | Limitação e capacidade | Confirmar limites complementares, cota por origem, definição de contexto, TTL de reserva, janela de atividade e orçamento de KDF. Aprovar tolerância da medição de latência de recuperação e procedimentos sob saturação/indisponibilidade. |
| RT-SEC-08 | Entrega de e-mail e links | Confirmar fragmento e remoção de token, compatibilidade acessível dos clientes, captação local sem destinatário real, feedback de entrega e retry por nova emissão. Avaliar durabilidade adicional só se necessária e aprovada. |
| RT-SEC-09 | Privacidade e auditoria | Aprovar campos e códigos auditáveis sem textos livres sensíveis, permissões e conta de persistência, rotação com identificação da versão de digest e procedimento de incidente. Restrição de retenção permanece pendente. |
| RT-SEC-10 | Interface, tema e contratos | Aprovar telas e tratamento de foco, evolução da preferência global sem sobrescrever escolha e sem implementar componentes adiados. Confirmar rotas, schemas, validação, envelope, resposta de conflito, filtros e paginação antes de tocar a especificação executável. |

PEN-001 a PEN-005, consulta atualizada de vulnerabilidades antes de publicação e execução remota permanecem no controle. O risco residual de senha de fator único de oito caracteres requer avaliação de homologação. Os 20 cenários com leitor de tela real continuam condição da homologação final do MVP 1.0. [Riscos](RISKS.md) · [Modelo de ameaças](AUTH_SECURITY_THREAT_MODEL.md)

## Gate de implementação

1. Obter revisão final assinada do modelo físico, contratos REST e políticas de segurança. Resolver ou delimitar as escolhas acima, com responsáveis e evidências.
2. Registrar autorização específica nos documentos de controle e marcar TASK-SEC-00 como encerrada somente após decisão humana.
3. Iniciar execução local na ordem proposta, sem usar dados, usuários, destinatários ou ambientes de produção. Resultados serão adicionados em registro próprio.

**STATUS: AGUARDANDO APROVAÇÃO TÉCNICA FINAL E AUTORIZAÇÃO DE IMPLEMENTAÇÃO DA ETAPA 03 — AUTENTICAÇÃO E SEGURANÇA.**

## Gate inicial da implementação — 04/12/2026

O responsável confirmou DEC-SEC-01 a DEC-SEC-30, RT-SEC-01 a RT-SEC-10, escopo, matriz administrativa e os 24 critérios complementares. A autorização de desenvolvimento foi concedida sob a condição de aprovação técnica do gate inicial. **Parecer do gate: reprovado para início da implementação nesta revisão. TASK-SEC-00 bloqueada por decisões específicas.** Este parecer não avalia funcionalidade implementada.

### Classificação dos 20 itens

| Nº | Item | Classificação | Resultado e evidência |
|---|---|---|---|
| 01 | Schema físico PostgreSQL | Satisfatório com ressalvas não impeditivas | Índice parcial de nomes ativos, chaves UUID e 13 tabelas na proposta revisada. Integridade dinâmica ainda requer banco descartável. |
| 02 | Schema Prisma proposto | Satisfatório | Prisma 7.10.1 validou cópia temporária do trecho documental com `generator` e `datasource` da fundação. Nenhum schema executável foi alterado. |
| 03 | Primeira migration funcional | Satisfatório com ressalvas não impeditivas | `prisma migrate diff` gerou DDL em memória, com as mesmas 13 tabelas da proposta. A DDL manual acrescenta índices parciais, checks e seeds. Aplicação, equivalência física, rollback e recuperação continuam pendentes. |
| 04 | Relacionamentos e restrições | Satisfatório | Revisão independente conferiu relacionamentos, FKs, chaves compostas e índices. Novo índice parcial aplica RT-SEC-03 sem impor unicidade a equipes arquivadas. |
| 05 | Integridade referencial | Satisfatório com ressalvas não impeditivas | FKs preservam associações e histórico no desenho. Validação com efeitos reais e não regressão pertence ao Lote 01. |
| 06 | Concorrência e transações | Bloqueado | Trava consultiva transacional elimina a necessidade de UPDATE em `Role`. Falta decidir o predicado da última administração efetiva, pois ele define se uma mutação é permitida. |
| 07 | Contratos REST | Bloqueado | 40 operações revisadas. A emissão delegada com 201/409 distingue destinatário elegível de conflito mesmo sem permissão de consulta. A resposta efetiva depende da decisão GATE-SEC-02. |
| 08 | Contrato OpenAPI | Bloqueado | Prefixo, envelope e saúde preservados. A atualização do schema de emissão depende do fechamento do REST. OpenAPI executável preservado. |
| 09 | Políticas de autenticação | Bloqueado | DEC-SEC-11 exige base de senhas comuns/comprometidas. Não foi localizada base autorizada no checkout. A política deliberadamente impede cadastro, bootstrap e troca/reset na ausência da base. |
| 10 | Políticas de sessão | Satisfatório com ressalvas não impeditivas | Especificados limites 60 min/12 h, renovação elegível e revogação. Limpeza e parâmetros operacionais não alteram o critério de sessão e terão evidência posterior. |
| 11 | Matriz granular de permissões | Bloqueado | Precedência, seis perfis e delegação por ação estão definidos. O conjunto essencial para recuperação administrativa depende de GATE-SEC-01. |
| 12 | Fronteiras de confiança | Satisfatório com ressalvas não impeditivas | Contrato lógico local detalhado abaixo. Configuração física e validação de ambiente definitivo continuam separadas. |
| 13 | Modelo de ameaças | Satisfatório | Revisão independente confirmou os limites, ativos e riscos prospectivos. Ausência de resultados de runtime segue declarada. |
| 14 | Estratégia de auditoria | Satisfatório com ressalvas não impeditivas | Eventos por categoria, motivos fechados e persistência transacional. Privilégios e imutabilidade serão verificados localmente. Política definitiva de retenção segue pendente. |
| 15 | Critérios de aceite | Satisfatório | CA-AUTH-01 e CA-SEC-01 a CA-SEC-24 rastreados. A classificação acima avalia o plano, sem substituir o futuro aceite dos critérios. |
| 16 | Estratégia de testes | Satisfatório | Baseline histórica de 56 + 30 preservada. O plano inclui 20 usuários simultâneos, unicidade e disputas da última administração efetiva. |
| 17 | Inventário das interfaces | Satisfatório com ressalvas não impeditivas | 12 telas e tema global mapeados. Ajustados retorno 409 genérico e consulta pública de convite sem destinatário. A tela de convites depende do contrato da rota delegada. |
| 18 | Dependências técnicas | Satisfatório com ressalvas não impeditivas | Argon2id nativo disponível no Node local, com microteste preliminar. Versão em CI, PHC, verificação de vetores, concorrência do serviço e fonte do corpus permanecem etapas distintas. |
| 19 | Riscos residuais | Satisfatório | Riscos de fator único, autoridade administrativa, contratos e entrega registrados. Nenhum risco foi aceito em nome do responsável. |
| 20 | Pendências oficiais | Satisfatório | PEN-001 a PEN-005, CA-FUND-022, CA-DS-05, execução remota, nova consulta de vulnerabilidades, SMTP e retenção preservados. |

### Decisões que bloqueiam o gate

| ID | Quem decide | Proposta para decisão específica | Impacto |
|---|---|---|---|
| GATE-SEC-01 | Responsável pelo produto, com arquitetura, segurança e dados | Exigir **uma mesma conta ativa**, com vínculo ADM vigente e sem restrição efetiva nas operações `admin.users.read`, `admin.users.reactivate`, `admin.roles.read`, `admin.permissions.read`, `admin.user-roles.read`, `admin.user-roles.update`, `admin.user-permissions.read` e `admin.user-permissions.update`. São operações que permitem localizar e reabilitar uma conta e restaurar delegações. Preservar também a proteção de desativação de DEC-SEC-06. A alternativa de dividir a recuperação entre contas afeta quais restrições e remoções são permitidas. | RT-SEC-04 aprova a obrigação, mas não escolhe quais permissões constituem autoridade efetiva. O valor altera quem fica impedido de desativar, remover perfis ou aplicar restrições. Afeta modelo, matriz, integração e os testes de concorrência. |
| GATE-SEC-02 | Responsável pelo produto e segurança, com backend/UX para ajustar contrato | Preservar 201/409 no fluxo de ADM com consulta autorizada. Para emissor delegado sem direito de consultar usuários, recomendar 202 uniforme com recibo opaco para conflito ou emissão aceita, sem expor situação do destinatário. O identificador do convite para reenvio/revogação deve chegar por fluxo administrativo autorizado, sem listagem ou consulta de status que recrie a exposição. A alternativa é aceitar explicitamente 201/409 para o delegado, reconhecendo a inferência de elegibilidade. | A resposta muda o contrato de emissão, o retorno da UI e os testes. Preservar o contrato antes dessa decisão ou alterá-lo sem autorização entraria em divergência com RT-SEC-09/10. |
| GATE-SEC-03 | Responsável pelo produto ou custodiante de segurança/dados autorizado | Autorizar corpus local versionado de hashes do **Pwned Passwords** para comparação offline, com cobertura de senhas comuns validada, manifestos de origem/versão/checksum e distribuição fora do Git, ou indicar artefato interno autorizado com as mesmas evidências. Nenhuma senha, hash de senha de usuário ou prefixo vai a um serviço externo. Checar tamanho, política interna e rotina de atualização antes da aquisição. [Fonte oficial e formato offline](https://haveibeenpwned.com/api/v3#DownloadingAllPwnedPasswordsHashes) | Sem o corpus aprovado e disponível, não há bloqueio efetivo conforme DEC-SEC-11 nem caminhos de provisionamento/alteração utilizáveis conforme a política de falha. Fixture sintética serve apenas ao futuro teste. |

### Escolhas técnicas conciliadas e evidências

- **Persistência:** `Team.nameNormalized` obrigatório, unicidade parcial de equipes ativas, resposta 409 genérica e trava consultiva transacional para as operações de autoridade. Usar relógio real pós-lock para decisões de expiração, sem ampliar o privilégio SQL do runtime. Responsáveis previstos: PostgreSQL/Prisma e backend. [Modelo físico](AUTH_SECURITY_DATA_MODEL.md)
- **BFF local:** contraste de origens pela origem pública configurada e realmente observada, escopos distintos para SSR e mutações, encaminhamento por lista fechada e autenticação do salto local com chave de serviço gerenciada fora do Git. A atestação candidata vincula método, caminho, corpo, origem, instante e identificador de uso. O Nest verifica escopo e frescor, falha fechado e recusa reapresentação em mutações. Confiança de proxy fica desativada por padrão local. Arquitetura e segurança devem implementar a canonicalização e comprovar o controle por integração antes da homologação. Esta seleção lógica não resolve topologia nem custódia física de produção. [Políticas](AUTH_SECURITY_POLICIES.md)
- **Argon2id:** verificação com `node:crypto.argon2` no Node 24.22.3, Windows x64, Intel i5-12400F, 12 contextos disponíveis. Usou entrada sintética fixa, nonce aleatório novo por derivação e saída de 32 bytes, memória 64 MiB, três passagens e paralelismo 4. Após aquecimento, cinco amostras sequenciais ficaram entre 64 e 75 ms. Uma rajada de 20 derivações levou 957 ms, com P95 observado de 951 ms e pico de RSS do processo de 305.000 KiB. É microteste do runtime local, não teste com 20 usuários da aplicação ou evidência para produção. Backend/QA devem verificar formato, vetores, versões-alvo, orçamento do serviço e limitação com o aplicativo real. [API Node.js v24](https://nodejs.org/docs/latest-v24.x/api/crypto.html#cryptoargon2algorithm-parameters-callback)
- **Schema:** primeira tentativa de validar só o trecho Markdown falhou por falta de `datasource`, que o próprio documento prescreve reutilizar. Repetição com os blocos da fundação passou. DDL comparado por nomes de tabelas, sem aplicar migration nem consultar banco.
- **Revisão independente:** dados encontrou a lacuna de unicidade e o conflito de privilégios na trava de `Role`; segurança encontrou as pendências de corpus, delegação e contrato de confiança; QA confirmou 12 telas, 25 critérios e a linha de base de 86, e apontou ajustes de interface e carga. As três revisões foram documentais. [Plano de testes](AUTH_SECURITY_TEST_PLAN.md)

### Limite atual

Nenhum lote executável começou. Sem migrations aplicadas, dependências instaladas, e-mails enviados, construção da aplicação, suíte de aplicação executada, critérios de implementação aprovados ou aceite humano de entrega. As 86 aprovações permanecem históricas. Próxima atividade permitida: registrar as três escolhas específicas, retestar o detalhamento afetado e reclassificar TASK-SEC-00.

## Reteste após aprovação complementar — 04/12/2026

**Resultado: satisfatório para iniciar a implementação.** TASK-SEC-00 concluída e DEC-SEC-30 atendida no gate documental. O parecer inicial acima permanece como histórico. Conferidos os oito códigos essenciais na matriz e no seed, a trava consultiva e o índice parcial de equipes ativas no modelo, o contrato 202 e seu DTO, a base offline com falha fechada e a cobertura dos critérios afetados. O trecho Prisma e a DDL da revisão inicial não receberam mudanças estruturais neste reteste. As revisões não afetadas continuam válidas. A obtenção integral do corpus depende de autorização pelo volume estimado; o plano admite fixtures sintéticas para implementação e testes locais. Aplicar migrations e validar contratos executáveis, privacidade observável e controle transacional fazem parte dos lotes, sem declaração antecipada de aceite.
