# Etapa 03 — Auditoria complementar

**Data:** 04/12/2026  
**Escopo:** identidade, sessões, administração, autorização, auditoria de identidade, privacidade, desempenho e acessibilidade. Desenvolvimento e testes em loopback, usando PostgreSQL 17.12 descartável, Chromium local, destinatários fictícios e corpus sintético. A revisão defensiva desta rodada combinou leitura do código e verificações funcionais de resultados de autorização. Não foi feita varredura ofensiva.

## Resultado e entregas

| Entrega | Evidência |
|---|---|
| 25 critérios, incluindo os 12 originalmente parciais | [Matriz de aceite atualizada](AUTH_SECURITY_ACCEPTANCE_MATRIX.md) |
| 40 operações REST, cobertura positiva, negativa e lacunas | [Matriz de cobertura](AUTH_SECURITY_COVERAGE_MATRIX.md) |
| Percentis de cadeia e de consultas isoladas | [Relatório de performance](AUTH_SECURITY_PERFORMANCE_REPORT.md) |
| Alternativas de corpus e aderência às regras aprovadas | [Avaliação do corpus](AUTH_SECURITY_PASSWORD_CORPUS_EVALUATION.md) |

As rodadas locais finais somam 122 testes aprovados, zero reprovados e zero ignorados. O total abrange os 115 testes históricos reexecutados, seis verificações complementares (cinco de identidade e uma de acessibilidade) e uma medição automatizada. Seis critérios passaram a aprovados no recorte local, totalizando 19. Seis continuam parcialmente verificados.

| Bloco reexecutado | Aprovados |
|---|---:|
| Unidades da API | 59 |
| Integração HTTP da fundação | 9 |
| Integração PostgreSQL e E2E da fundação | 4 |
| Design System, unidade e Chromium, incluindo a regressão visual | 30 |
| Identidade, integrações PostgreSQL de esquema, sessões e administração | 8 |
| Identidade, E2E histórico no Chromium | 5 |
| Complementares de identidade e acessibilidade | 6 |
| Medição isolada de performance | 1 |

Lint, formatação, tipagem dos workspaces, builds NestJS e Next.js e conferência do OpenAPI passaram. Os 56 testes da Fundação e os 30 do Design System estão incluídos nos 115 históricos.

## Controles de acesso e identidade

| Superfície | Evidência complementar | Limite restante |
|---|---|---|
| Perfis, permissões e negação | O titular recebeu dois perfis na mesma conta. Usuário autorizável recebeu ALLOW para emitir convite, obteve 202 no mesmo cookie e passou a receber 403 após DENY. A autotentativa de elevar a concessão foi negada na API. O titular sem perfil acessou seu próprio estado. | Capacidade por projeto e produção não entram nesta etapa. A validação das oito permissões essenciais é proteção transacional reexecutada na integração PostgreSQL. |
| Sessões e usuários | Dois clientes isolados abriram sessões da mesma conta, consultaram a lista e revogaram seletivamente a sessão não atual. A sessão revogada ficou indisponível. Desativação invalidou a sessão, login negativo ficou indistinguível de conta ausente, reativação exigiu novo login e revogação administrativa encerrou o acesso novo. A baseline mantém as provas de logout e dos limites de 60 minutos e 12 horas. | Quotas de origem devem ser verificadas na topologia aprovada. |
| Convites | A API emitiu um convite com 72 h, consultou-o com ADM, negou leitura anônima, substituiu o token com reenvio, rejeitou token vencido e permitiu apenas um de dois aceites concorrentes. Revogação precedeu conflito ao reenviar. | Cobertura faltante em autorização negativa por rota e limite de reenvios no [inventário](AUTH_SECURITY_COVERAGE_MATRIX.md). |
| Redefinição e privacidade | Em quatro solicitações, os corpos 202 permaneceram idênticos. O capturador local recebeu três links. Só o último continuou utilizável, e o token expirado de 30 min foi recusado. A redefinição real e a revogação de sessões foram provadas na baseline anterior. | Comparação temporal por estado cadastral, saturação de fila e SMTP real seguem pendentes. |
| Limitação de login | Cinco falhas por conta, sexto login com credencial fictícia correta ainda negado, sem Retry-After ou indicação específica da conta. Outra conta testada prosseguiu normalmente. | Provar limite de origem, janela de liberação e emissão HTTP de Retry-After numa topologia com proxy confiável. |

As decisões de acesso examinadas são aplicadas em NestJS, via sessão, autorização explícita e resolução de capacidades com precedência deny. A interface usa as capacidades para navegação e feedback. A asserção 403 foi feita diretamente na API pública do BFF, independentemente da visibilidade da ação. [Motor de autorização](../../apps/api/src/administration/authorization.ts) · [Testes complementares](../../tests/identity/complementary-audit.spec.ts)

## Auditoria e minimização

| Família de eventos autorizados | Origem e campos examinados | Evidência e lacuna |
|---|---|---|
| Sessão e credencial | Login, falha de autenticação, logout, autorrevogação, revogação administrativa, mudança e recuperação de senha. Atores de sessão são resolvidos no servidor e eventos anônimos não inventam usuário. | Login, negação, revogações e solicitação exercitados. Mudança de senha e seus metadados detalhados seguem sem cenário dedicado. |
| Convites e entrega | Emissão, reenvio, revogação, aceite e resultado da entrega. O evento de entrega é do sistema, e a imagem do token não é registrada no evento. | A mesma correlação entre emissão e entrega foi comprovada por consulta ao banco. Para emissor delegado o 202 não contém ID, Location, destinatário ou confirmação de entrega. O diagnóstico do reenvio por referência permanece como risco residual já auditado. |
| Administração | Bootstrap, atualização, desativação, reativação, criação/edição/arquivamento de equipe, vínculo de equipe, alteração de papéis e permissões e negação de acesso. | O papel de runtime teve INSERT em auditoria e não teve UPDATE/DELETE/TRUNCATE. Catálogo lido sem permissão de escrita. Eventos de alteração são gravados junto da transação, com exceção de negações após rollback. Falta confirmar toda a taxonomia por testes de evento individual, especialmente edição de equipe e fluxos de operação excepcional. |
| Tráfego técnico | O log HTTP registra método, molde da rota, status, duração e correlação. O filtro sanitiza exceções e a API final não oferece consulta geral de auditoria. | Revisão de código e prova do esquema de privilégios. Logs da rodada não foram exportados com corpos de pedidos nem com os links de captura. Retenção, proteção de arquivos e acesso operacional seguem pendentes. |

[Helper de auditoria](../../apps/api/src/auth/identity-audit.ts) · [Logger HTTP](../../apps/api/src/create-api-app.ts) · [Auditoria histórica](AUTH_SECURITY_AUDIT_REPORT.md)

A consulta ao PostgreSQL após a regressão de identidade encontrou 40 eventos, 11 ações distintas e resultados `REJECTED` e `SUCCEEDED`. Os 40 eventos possuíam correlação. Todos os atores do tipo `USER` tinham identificador. Dois pares de emissão e entrega compartilhavam o mesmo recurso e a mesma correlação. A consulta encontrou zero ocorrências de chaves de primeiro nível para e-mail, senha, token, cookie, autorização, IP, segredo ou URL nos metadados. Essa checagem de metadados e a leitura do logger cobrem a amostra e os campos avaliados. A operação em ambiente final deverá verificar destino, retenção, acesso e sanitização em condições reais.

## Acessibilidade das 12 telas

Todas as páginas abaixo foram abertas individualmente em 390 × 844, em dois temas. Em cada rota o teste confirmou título principal visível, alcançou o link de salto por teclado e confirmou o foco em `main` após Enter. As 24 combinações passaram nas regras axe executadas e sem overflow horizontal global. Esse recorte avalia a página no estado encontrado, e não todas as transições assíncronas.

| Tela | Estado e interações com evidência | Verificação assistiva ou manual pendente |
|---|---|---|
| Login | Formulário inicial nos dois temas. Baseline de identidade verifica rótulo de senha, tabulação e persistência do tema. | Anúncio de senha inválida, limites e recuperação do foco após erro. |
| Aceitação de convite | Tela inicial e estado de link ausente/inválido no ensaio. Baseline percorre convite válido e feedback final. | Anúncio de validação em processamento, validade e erro no formulário. |
| Recuperação | Formulário inicial. Respostas neutras e limite demonstrados via HTTP. | Anúncio do retorno neutro, ocupação e prioridade da região viva. |
| Redefinição | Tela inicial com link ausente/inválido. Baseline percorre reset válido. | Leitura de requisitos, erro, foco e mensagem de sucesso. |
| Alteração de senha | Formulário autenticado nos dois temas. | Ocupação, erros associados aos campos e rotação após salvar. |
| Minhas sessões | Tela autenticada e estado inicial de lista. Revogação seletiva via HTTP. | Tabela, identificação da sessão atual, revogação, foco e anúncio de atualização. |
| Administração de usuários | Tela autenticada e estrutura de consulta. | Navegação de tabela/filtros, modais e confirmação audível de desativação e reativação. |
| Administração de equipes | Tela autenticada. Baseline verifica criar, associar, foco após fechar modal e arquivar. | Leitura da lista de membros e anúncios de conflito, inclusão e arquivamento. |
| Administração de convites | Tela autenticada e painel inicial. | Anúncio do 202 e distinção entre pendente, revogado e entrega, com diferentes permissões. |
| Administração de perfis e permissões | Tela autenticada, catálogo e estrutura inicial. | Seletores e efeitos ALLOW/DENY audíveis, foco e resposta após confirmação. |
| Acesso negado | Estado terminal, título, link de salto e axe nos dois temas. | Confirmar apresentação da mensagem e navegação de retorno em leitor real. |
| Sessão expirada | Estado terminal, título e link de salto. | Fluxo ao expirar durante atividade, foco no destino e anúncio. |

Não houve execução com tecnologia assistiva real. Os 20 cenários do CA-DS-05 continuam obrigatórios antes da homologação final. As 12 verificações acima não constituem certificação WCAG 2.2 AA. [Teste complementar](../../tests/identity/complementary-accessibility.spec.ts) · [Relatório histórico CA-DS-05](DESIGN_SYSTEM_ACCESSIBILITY_REPORT.md)

## Defeitos, correções e limites

A primeira rodada detectou uma hipótese incorreta no teste novo de navegação: pressupunha que o primeiro Tab cairia no link de salto, embora as páginas possam focar o título na entrada. O reteste percorreu a ordem de teclado e exigiu que Enter transferisse o foco para `main`. Nenhum teste histórico foi relaxado. As verificações complementares não confirmaram defeito funcional impeditivo no recorte testado e não exigiram mudança de código de runtime.

Na regressão histórica de identidade, a seleção por expressão regular foi interrompida pela interpretação de pipe no Windows. Uma tentativa posterior selecionou explicitamente os dois arquivos, porém usou chaves descartáveis em Base64 comum e recebeu HTTP 503 na fronteira, conforme a validação da configuração. Com as duas chaves locais no formato canônico Base64URL, os cinco testes passaram sem alteração dos seus arquivos. A instrumentação da medição foi ajustada para ler o contador de CPU no locale pt-BR. [Medição e limitações](AUTH_SECURITY_PERFORMANCE_REPORT.md)

Riscos históricos preservados: um único identificador de origem em loopback, replay por instância, papel de auditoria operacional, fila/capturador local e diagnóstico no reenvio autorizado. A base de senhas real não foi obtida. Permanecem PEN-001 a PEN-005, CA-FUND-022, CA-DS-05, SMTP corporativo, nova consulta de vulnerabilidades antes da publicação e execução remota de CI.

## Pendências e recomendações

| Classe | Próxima evidência |
|---|---|
| Local e validação manual | Executar o bootstrap em terminal interativo, verificar o eco e os códigos de saída, e completar os casos HTTP sensíveis priorizados na matriz REST. |
| Validação manual assistiva | Percorrer formulário, diálogo, foco, feedback e transições de estado com tecnologia assistiva real. Preservar a execução obrigatória dos 20 cenários do CA-DS-05 antes da homologação final. |
| Decisão humana e serviço externo | Selecionar a estratégia de corpus compatível com a política offline após validação de capacidade e do processo de atualização. Obter configuração autorizada de SMTP corporativo e testar entrega e falhas. |
| Infraestrutura e homologação operacional | Verificar HTTPS, proxy confiável, quotas por origem e contexto, política de logs, reteste de dependências e execução remota de CI. Medir carga sustentada, incluindo fila do login, com massa representativa. |

## Parecer

**APROVADO COM RESSALVAS para decisão humana sobre o recorte local.** A matriz registra os pontos ainda parciais e as evidências necessárias para homologação operacional. Etapa 04, publicação e aceite humano permanecem separados.

**STATUS: AGUARDANDO DECISÃO HUMANA SOBRE O ACEITE DA ETAPA 03 APÓS AUDITORIA COMPLEMENTAR.**
