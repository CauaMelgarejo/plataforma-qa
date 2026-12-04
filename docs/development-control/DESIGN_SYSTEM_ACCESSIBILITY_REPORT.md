# Relatório de acessibilidade — Etapa 02, Design System

**Data:** 04/12/2026  
**Escopo:** CA-DS-05, catálogo local `/design-system`, identidade verde-petróleo nos temas Claro e Escuro  
**Situação técnica:** CA-DS-05 parcialmente verificado  
**Parecer técnico:** **APROVADO COM RESSALVAS**  
**STATUS: AGUARDANDO DECISÃO HUMANA SOBRE O ACEITE FINAL DA ETAPA 02 — DESIGN SYSTEM.**

## Ambiente e execução

| Item | Registro |
|---|---|
| Sistema operacional | Windows 11, versão 25H2, build 26200.9974. |
| Leitor de tela localizado | Narrador do Windows, executável versão 10.0.26100.9949. O NVDA não foi localizado nos caminhos de instalação consultados. |
| Leitor de tela usado para executar cenários | Nenhum. A abertura do Narrador foi interrompida antes dos cenários. O responsável desligou o Narrador e instruiu a mantê-lo desligado. |
| Navegador das evidências anteriores | Chromium do Playwright, revisão 1255, versão 159.0.8154.6 conforme o manifesto local. |
| Navegador da validação assistiva | Sem sessão de teste. O executor humano deverá registrar o navegador e a versão efetivamente usados. |
| Catálogo | Next.js em desenvolvimento, em `127.0.0.1`, com dados fictícios. A instância temporária de preparação foi encerrada. |
| Cenários assistivos e anúncios observados | 0 de 20 executados. Nenhum anúncio observado ou transcrito. |

## Evidências verificadas e limites

- **Axe-core:** duas execuções anteriores passaram, uma por tema, no catálogo, no diálogo e na aba de estados. O resultado se limita às regras e superfícies exercitadas. [Suíte de acessibilidade](../../tests/design-system/acessibilidade.spec.ts)
- **Teclado e layout:** as execuções anteriores cobriram navegação lateral, abas, foco e Escape em sobreposições, retentativa, controles nativos, reflow a 320 px e as quatro referências visuais. [Suíte do catálogo](../../tests/design-system/catalogo.spec.ts) · [Referências visuais e execução](DESIGN_SYSTEM_IMPLEMENTATION_REPORT.md#evidências-visuais-e-responsividade)
- **Árvore de acessibilidade do Chromium:** a inspeção anterior encontrou a região principal, navegações nomeadas, abas, tabela com cabeçalhos e diálogo com campos rotulados. O foco voltou a “Novo cenário” após Escape. Essa inspeção comprova a exposição de elementos e o comportamento de foco observados no navegador. O conteúdo, o momento e a ordem dos anúncios do leitor seguem sem evidência. [Relatório original](DESIGN_SYSTEM_IMPLEMENTATION_REPORT.md#revisões-independentes-e-acessibilidade)

## Preparação do roteiro manual

1. Em uma sessão autorizada, use um leitor já disponível. Dê preferência a NVDA com Chromium no Windows. O executor humano pode usar outro leitor autorizado, inclusive o Narrador, e deve registrar a combinação efetivamente utilizada. Use uma janela dedicada ao catálogo.
2. Na raiz do repositório, com Node 24.22.3 e as dependências já disponíveis, execute no PowerShell:

   ```powershell
   $env:API_BASE_URL = ''
   $env:NEXT_TELEMETRY_DISABLED = '1'
   pnpm --filter @qa/web dev --port 43122
   ```

   Abra `http://127.0.0.1:43122/design-system` no navegador. O script do frontend já configura o bind em `127.0.0.1`. Use somente dados fictícios. Ao terminar, encerre o servidor com Ctrl+C.

3. Execute os 20 cenários no tema Claro. Repita os cenários 03, 11–14, 16–17 e 19–20 no Escuro para verificar foco, estados e controles nos dois temas. Repita qualquer outro cenário em que haja diferença de apresentação ou comportamento. No cenário 03, teste também com a janela estreita, em torno de 390 px.
4. Para navegação por texto, regiões e tabelas, use o modo de leitura do leitor. Para operar os controles, use Tab, Shift+Tab, Enter, Espaço, setas e Escape conforme o componente. Nas abas, alterne para o modo de foco ou interação se o leitor interceptar as setas. No Narrador, o guia oficial descreve a lista de regiões, os comandos de tabela e a recapitulação de fala. [Comandos do Narrador](https://support.microsoft.com/en-us/accessibility/windows/narrator/appendix-b-narrator-keyboard-commands-and-touch-gestures) · [Recapitulação de fala](https://support.microsoft.com/en-us/accessibility/windows/narrator/complete-guide-to-narrator)
5. Registre a fala efetiva na ordem em que ocorreu, incluindo silêncio, repetição e interrupção relevantes. As palavras exatas podem variar entre leitor, idioma e nível de verbosidade. Avalie se nome, estado e contexto foram comunicados. Use histórico de fala, quando disponível, ou transcrição manual. Restrinja as evidências ao catálogo fictício.

## Roteiro dos 20 cenários

Todos os cenários abaixo estão **pendentes de execução humana**. Os resultados esperados descrevem a informação que deve ser comunicada.

| Nº | Cenário | Passos manuais | Resultado esperado |
|---|---|---|---|
| 01 | Regiões principais | Recarregue. Liste ou percorra as regiões no leitor. Pressione Tab até “Ir para o conteúdo” e ative o link. | Identifica o cabeçalho do catálogo, a barra lateral, o conteúdo principal e as navegações nomeadas “Contexto do catálogo” e “Localização”. O link de salto leva ao conteúdo principal. |
| 02 | Navegação pela sidebar | Na barra lateral expandida, percorra “Visão geral” e “Projeto Aurora” com Tab e Shift+Tab. Ative “Visão geral” e depois “Voltar ao projeto”. | Nomes e contexto selecionado são compreensíveis. O retorno leva ao conteúdo do projeto com foco no título “Cenários de teste”. |
| 03 | Expandir e recolher a sidebar | Ative “Alternar barra lateral” duas vezes. Em janela estreita, abra novamente, navegue até os itens e feche por Escape. | O controle informa expandido ou recolhido. No desktop, os destinos mantêm nomes no modo compacto. Na janela estreita, o painel aberto recebe foco em “Fechar navegação”, e Escape devolve o foco ao alternador. |
| 04 | Abas e aba selecionada | Alcance “Cenários” no grupo “Demonstração”. Use seta para a direita para abrir “Componentes e estados” e seta para a esquerda para voltar. | Ouve os nomes e o estado selecionado da aba ativa. O painel acompanha a seleção, e o conteúdo da aba inativa fica fora da navegação. |
| 05 | Cabeçalhos e células da tabela | Na aba “Cenários”, localize “Cenários fictícios” com o comando de tabela do leitor. Percorra a linha de cabeçalhos e navegue entre células em duas linhas. | O leitor identifica a tabela, informa os cabeçalhos de coluna e associa o nome do cenário à linha. Os valores podem ser entendidos no contexto de cada coluna. |
| 06 | Filtros | Percorra “Filtros de cenário”. Digite um código fictício em “Buscar por nome ou código”, confira “Situação” e “Prioridade”, aplique e limpe. | O grupo e cada controle têm nome. As ações “Aplicar filtros” e “Limpar filtros” são distintas. A contagem reflete as mudanças de resultado. |
| 07 | Paginação | Com os filtros limpos, localize “Paginação”. Vá à segunda página com “Próxima página”. Confira os controles nos dois limites e retorne. | Identifica a página atual, os comandos e o estado indisponível em cada limite. A mudança de página é comunicada, e a navegação de volta permanece alcançável por teclado. |
| 08 | Rótulos de formulário | Abra “Novo cenário” e percorra “Nome do cenário”, “Área”, “Prioridade” e “Descrição”. Explore as opções das seleções. | Os quatro campos têm nomes distintos, papéis reconhecíveis e, quando aplicável, opções e valores atuais identificáveis. |
| 09 | Campos obrigatórios | No diálogo, coloque foco em “Nome do cenário”, depois em “Descrição”. | “Nome do cenário” é identificado como obrigatório sem depender do asterisco. “Descrição” não é apresentada como obrigatória. |
| 10 | Mensagens de validação | Abra “Novo cenário”. Deixe o nome vazio e ative “Revisar cadastro”. Depois feche, abra “Componentes e estados” e foque “Nome de exemplo”. | A tentativa de envio é impedida e a exigência do campo é comunicada. No exemplo de erro, o leitor associa “Informe um nome para continuar.” ao campo inválido. Registre separadamente a validação nativa e a mensagem da amostra. |
| 11 | Abertura e identificação de diálogos | Abra “Novo cenário”, preencha um nome fictício e ative “Revisar cadastro”. | A abertura de cada diálogo comunica seu papel e nome. “Novo cenário” e “Confirmar ação” têm contextos distintos. A confirmação explica que os dados não serão salvos. |
| 12 | Foco dentro dos diálogos | Em “Novo cenário” e em “Confirmar ação”, percorra controles com Tab e Shift+Tab, inclusive ao passar pelo primeiro e último controle. | O foco inicial é útil à tarefa. Na confirmação, a ação segura recebe foco inicial. Controles da página ao fundo ficam fora da tabulação enquanto o modal está aberto. |
| 13 | Escape e retorno de foco | Em “Confirmar ação”, use Escape para voltar ao formulário. Use Escape de novo e confira o foco. Repita ao abrir “Confirmar ação” por “Destrutivo”, na aba de amostras. | A confirmação do cadastro volta ao formulário. O fechamento final devolve o foco ao acionador original, “Novo cenário” ou “Destrutivo”, conforme o fluxo. |
| 14 | Painel lateral | Ative “Painel lateral” e depois repita a abertura pelo botão “Ver QA-024” da tabela. Percorra o detalhe e feche por Escape. | Identifica “Detalhes do cenário” como painel modal, lê os dados do cenário selecionado e devolve o foco ao acionador correto. |
| 15 | Notificações e mensagens de feedback | Preencha o cadastro fictício e confirme. Após retornar ao catálogo, aguarde antes de pressionar outra tecla. Na aba de amostras, leia Sucesso, Erro, Aviso e Informação. | O leitor anuncia “Ação demonstrativa concluída. Nenhum registro foi salvo.” sem exigir busca manual ou tirar o foco do acionador. As quatro amostras têm títulos e mensagens distinguíveis. |
| 16 | Carregamento | Em “Componentes e estados”, leia “Sem dados e carregamento”. Depois acione “Tentar novamente” e aguarde a conclusão. | O estado “Carregando cenários…” e o indicador de espera são compreensíveis. O esqueleto decorativo não é lido. A retentativa comunica sua progressão quando exposta e permite identificar a conclusão. |
| 17 | Estados desabilitados | Na aba de amostras, localize “Desabilitado” pelo modo de leitura e percorra a mesma área com Tab. Compare com “Salvando…”. | O botão desabilitado expõe a indisponibilidade, não ativa ação e fica fora da ordem normal de Tab. “Salvando…” expõe a indisponibilidade temporária e o texto de ocupação. |
| 18 | Status em texto | Leia exemplos na coluna “Situação” e na seção “Identificação e recuperação”. | “Aprovado”, “Em revisão”, “Bloqueado” e “Rascunho” são distinguíveis pela fala, independentemente de cor ou ícone. |
| 19 | Seletor de tema | Percorra “Sistema”, “Claro” e “Escuro” no grupo “Tema”. Alterne com Espaço ou Enter. Recarregue em um tema explícito. | O grupo e as opções têm nomes. A opção ativa expõe o estado pressionado e a escolha explícita permanece após recarga. |
| 20 | Fluxo completo sem mouse | Comece em “Ir para o conteúdo”. Alterne tema, navegue pela sidebar e abas, aplique e limpe um filtro, pagine, abra e feche o painel e conclua um cadastro fictício. Use Tab e Shift+Tab para conferir a ordem e Escape para sair dos modais. | Todas as ações são alcançáveis e operáveis por teclado. O foco permanece visível e previsível, e os retornos comunicam a ação concluída. |

### Registro de execução

Preencha uma linha por cenário, tema e viewport. Registre também data, executor, leitor e versão, sistema operacional e build, navegador e versão, idioma, modo de leitura e configurações de fala relevantes. Se houver desvio, inclua os passos mínimos para reproduzir. Use `Aprovado`, `Reprovado`, `Bloqueado` ou `Não executado`.

| Cenário | Tema e viewport | Resultado esperado | Resultado obtido e anúncio literal | Situação | Evidência ou limitação |
|---|---|---|---|---|---|
| A preencher | A preencher | Referência ao roteiro | A preencher após execução real | Não executado | A preencher |

## Defeitos, correções e retestes

Esta rodada não produziu evidência assistiva suficiente para confirmar defeitos ou atribuir severidade. Não houve alteração de código, teste ou dependência. Os builds e os **86 testes aprovados** são os resultados da rodada local anterior, com **56 regressões da fundação e 30 testes do Design System**, zero falhas e zero ignorados. A regressão de código e os testes de acessibilidade não foram reexecutados nesta rodada documental. [Histórico de testes](TEST_RESULTS.md)

Se a execução humana encontrar um defeito, registre componente, causa raiz, severidade, cenário, tema e CA-DS-05, com evidência da fala e do foco. Vincule a correção e a regressão correspondente, quando aplicável, preservando os resultados anteriores.

## Matriz dos sete critérios

| Critério | Situação técnica | Evidência |
|---|---|---|
| CA-DS-01 | Verificado | Identidade verde-petróleo, preferência de sistema, persistência e referências claro/escuro. |
| CA-DS-02 | Verificado | Testes unitários e interação no Chromium com primitivas, formulário e feedback. |
| CA-DS-03 | Verificado | Navegação, tabela, diálogos, reflow e fluxo de foco documentados na execução anterior. |
| CA-DS-04 | Verificado | Catálogo e guia disponíveis em desenvolvimento. HTTP 404 no build de produção. |
| CA-DS-05 | **Parcialmente verificado** | Axe nos dois temas, teclado, foco, movimento reduzido, reflow, referências visuais e árvore de acessibilidade. Validação com leitor de tela pendente nos 20 cenários. |
| CA-DS-06 | Verificado | Build, lint, formatação, tipos, contrato OpenAPI e 56 regressões da fundação passaram na execução anterior. |
| CA-DS-07 | Verificado | Oito P1 autorizados entregues no catálogo com evidências de interação e recorte documentado. |

## Melhorias futuras

| Item | Registro para etapa futura |
|---|---|
| Preferência global de tema | Planejar a migração da preferência hoje restrita a `/design-system`, incluindo leitura inicial antes da hidratação e migração do cookie. |
| Regressão visual no GitHub Actions | Avaliar um ambiente reproduzível com versão de Chromium, sistema operacional, fontes, escala e viewport fixados. Versionar referências por plataforma e guardar diffs no CI quando essa execução for autorizada. |
| Tipografia `system-ui` | Registrar que métricas e fontes do sistema variam, com impacto em quebras de linha, altura de controles e screenshots. Verificar os sistemas suportados antes de consolidar referências. |
| Navegadores adicionais | Definir quais combinações de navegador e leitor representam o público e priorizar diferenças em diálogos nativos, teclado e regiões dinâmicas. |
| 14 componentes P1 adiados | Switch, Avatar, Tooltip, DatePicker, SearchInput, MultiSelect, UploadField, DropdownMenu, SortControl, ColumnVisibility, Popover, ContextMenu, Toast e Progress. |
| Sete estruturas especializadas adiadas | BoardStructure, ExecutionStructure, TimerDisplay, EvidenceStructure, HistoryStructure, IndicatorStructure e ChartStructure. [Inventário](DESIGN_SYSTEM_COMPONENT_INVENTORY.md) |

## Parecer técnico

**APROVADO COM RESSALVAS.** As evidências existentes sustentam seis critérios técnicos verificados. O CA-DS-05 permanece parcialmente verificado até a execução assistiva real. A cobertura atual não demonstra conformidade integral com WCAG 2.2 AA. O aceite final cabe ao responsável humano.

PEN-001 a PEN-005 continuam abertas. O CA-FUND-022 preserva a ressalva histórica registrada. A Etapa 03 permanece sem início.
