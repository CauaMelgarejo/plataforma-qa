# Relatório de implementação — Etapa 02, Design System

**Data:** 04/12/2026  
**Identidade aprovada:** A — Verde-petróleo  
**Escopo:** 25 P0 e oito P1, com catálogo técnico local no Next.js  
**Parecer:** build e suítes locais aprovados. A verificação com leitor de tela permanece pendente no CA-DS-05. O aceite humano continua pendente.

## Resumo executivo

A validação prévia do protótipo standalone passou nos dois temas e em seis resoluções no Chromium, com servidor temporário em 127.0.0.1. As sete capturas mostram a identidade aprovada, os diálogos, o painel e os estados. Depois desse gate foram implementados os 33 componentes autorizados e a rota local `/design-system`. A Etapa 03 não foi iniciada.

O catálogo diferencia contextos global e de projeto, preserva aba, filtro, página e referência de rolagem no exemplo, e oferece cadastro, confirmação e detalhes exclusivamente demonstrativos. Tema Sistema segue CSS do navegador, enquanto Claro e Escuro persistem via cookie restrito a `/design-system`. A resposta do servidor pode ler a preferência antes da hidratação. As superfícies usam `system-ui`, espaçamentos e papéis semânticos verde-petróleo em claro e escuro. Aprovação, aviso, erro e informação mantêm papéis distintos. Os aliases e tokens da página técnica original foram preservados.

## Escopo, arquivos e dependências

- [Escopo fechado e critérios individuais](DESIGN_SYSTEM_AUTHORIZED_SCOPE.md) · [Acompanhamento dos 33 componentes](DESIGN_SYSTEM_COMPONENT_STATUS.md). Os 33 itens foram implementados e tipados. A tabela individual separa entrega de código de evidência de teste. Foram adiados 14 P1 fora do recorte e sete estruturas de etapas futuras. Ordenação independente, visibilidade de colunas e densidade compacta não entraram.
- Arquitetura em `apps/web/src/components/{ui,forms,feedback,data,navigation}`. Os estilos de componentes e temas estão em `components/{basics,composites}.css`, `styles/design-tokens.css` e `design-system/catalog.css`. A entrada dev fica em `app/design-system/` e os exemplos e guia em `design-system/`.
- Testes novos: `apps/web/src/design-system/design-system.test.ts`, `playwright.design-system.config.ts` e `tests/design-system/*.spec.ts`. `package.json` inclui os scripts da suíte separados da fundação, `tsconfig.json` passa a verificar os arquivos Playwright da etapa e `pnpm-lock.yaml` registra `axe-core@4.14.1` como única dependência de desenvolvimento adicionada.
- Reuso de React, Next.js, Tailwind, aliases shadcn/ui e Lucide. Os controles nativos preservam semântica e evitam dependência adicional de runtime. Diálogos compartilham HTML `dialog` e o mesmo mecanismo de foco. Storybook e `packages/ui` ficam fora do recorte.
- Nenhum arquivo de backend, banco, contrato OpenAPI, página técnica ou teste existente foi alterado. Sem publicação ou módulos funcionais. CA-FUND-022 mantém o aceite humano com ressalva histórica. PEN-001 a PEN-005 seguem abertas.

## Evidências visuais e responsividade

O protótipo passou em **12 combinações** entre claro/escuro e 1920×1080, 1440×900, 1366×768, 1024×768, 768×1024 e 390×844. A revisão prévia apontou perda de foco na confirmação da aba de amostras, ausência de fechamento por teclado na sidebar móvel e contexto estático. A implementação usa origem de foco explícita, expansão móvel em fluxo e contexto sintético controlado.

[Registro e capturas](DESIGN_SYSTEM_PROTOTYPE_VALIDATION.md) · [Claro](evidencias/design-system/prototipo/a-claro.png) · [Escuro](evidencias/design-system/prototipo/a-escuro.png) · [390×844](evidencias/design-system/prototipo/a-mobile.png)

O catálogo implementado passou nas mesmas 12 combinações e no teste de reflow a 320 px. As quatro referências foram geradas no Windows com Chromium v1255, revisadas visualmente e comparadas em uma nova execução sem atualização das imagens. A revisão confirmou a hierarquia de navegação, o conteúdo principal e a disposição dos indicadores em ambos os temas.

[Desktop claro](../../tests/design-system/__screenshots__/win32/desktop-claro.png) · [Desktop escuro](../../tests/design-system/__screenshots__/win32/desktop-escuro.png) · [Móvel claro](../../tests/design-system/__screenshots__/win32/movel-claro.png) · [Móvel escuro](../../tests/design-system/__screenshots__/win32/movel-escuro.png)

## Quality gate

| Verificação | Comando ou evidência | Resultado |
|---|---|---|
| Lint, formatação e tipos | `pnpm lint`, `pnpm format:check`, `pnpm typecheck` com Node 24.22.3 | Passaram. |
| Unidade e renderização DS | `pnpm test:design-system:unit` | 9 de 9. Preferência de tema, estado ocupado, rótulos, associação de erro, status textual e separador. |
| Unidade da fundação | `pnpm test` | 43 de 43. |
| HTTP da fundação | `pnpm test:integration` | 9 de 9. Nest executado em loopback. |
| PostgreSQL da fundação | `pnpm test:postgres` | 2 de 2. PostgreSQL 17.12 descartável, restrito a loopback e encerrado ao final. |
| E2E da fundação | `pnpm test:e2e` | 2 de 2. Chromium em loopback com as aplicações reais. |
| Prisma e OpenAPI | `pnpm db:validate`, `pnpm db:generate`, `pnpm contracts:check` | Passaram. Contrato comparado com o artefato versionado. |
| Backend | Build TypeScript executado por `pnpm contracts:check` e pela etapa Nest de `pnpm build` | Passou. |
| Frontend, compilador padrão | `pnpm build` | Passou com Next.js 16.5.0 e Turbopack, incluindo checagem de tipos e prerenderização. |
| Playwright do catálogo | `pnpm test:design-system` | 21 de 21 em Chromium. Inclui axe, responsividade, quatro comparações visuais, interações e HTTP 404 no servidor executando o build de produção. |
| Dependências | Instalação offline do pacote de QA, `pnpm peers check` e `pnpm audit` | Verificações da sessão de implementação. Peers sem conflitos e zero vulnerabilidades no resultado registrado. A nova consulta antes de publicação segue pendente. |

O reteste somou **86 aprovados, zero reprovados e zero ignorados**, com 56 regressões da fundação e 30 casos do Design System. As execuções preliminares do protótipo e de geração das referências visuais ficaram fora da contagem.

Na sessão de implementação, o sandbox bloqueou loopback com `EACCES` e a compilação complementar com Webpack terminou com `EPERM` na prerenderização final. A autorização posterior permitiu o build padrão e as suítes locais. Na primeira rodada Chromium, a asserção de retorno à tabela comparou `innerText` com o texto bruto do DOM, que agrega as células de modo diferente. A suíte do Design System passou a usar `innerText` nos dois momentos e manteve a comparação integral da linha. Os 56 testes da fundação foram reexecutados sem alterações.

## Revisões independentes e acessibilidade

Agentes especializados participaram de UX e acessibilidade, frontend, arquitetura de componentes, QA e revisão defensiva. A revisão de código encontrou documentação de propriedades desalinhadas, rótulos de fixtures em componentes reutilizáveis, densidade compacta fora do recorte e recuperação/volta com perda de foco. Foram ajustados contratos do guia, injeção de rótulos por props, densidade padrão, busy na retentativa e retorno previsível de foco. A suíte Chromium confirmou os fluxos de teclado, retorno e foco cobertos.

A revisão defensiva conferiu dados fictícios, cookie de preferência restrito à rota e guarda server-side de desenvolvimento. O teste no servidor local executando o build de produção confirmou HTTP 404 para `/design-system`. A busca nos chunks produzidos não encontrou os marcadores `Conferir resumo do pedido` e `QA-024`. O fluxo de confirmação foi exercitado sem chamada à API ou persistência dos dados fictícios.

O axe não apontou violações nas regras executadas para catálogo, diálogo e estados nos dois temas. Passaram os testes de teclado, foco, reflow a 320 px e preferência por movimento reduzido. A inspeção da árvore de acessibilidade no Chromium encontrou as navegações nomeadas, a região principal, abas, tabela com cabeçalhos e o diálogo “Novo cenário” com campos rotulados. Após Escape, o foco retornou ao botão “Novo cenário”. A confirmação dos anúncios com leitor de tela representativo permanece pendente. A evidência cobre as superfícies exercitadas e é parcial para WCAG 2.2 AA.

## Matriz dos critérios de aceite

| Critério | Situação | Evidência e pendência |
|---|---|---|
| CA-DS-01 | Verificado | Tokens verde-petróleo, preferência de sistema, persistência, hidratação e referências dos dois temas. |
| CA-DS-02 | Verificado | Nove casos unitários da etapa e verificação em Chromium de formulário, controles nativos, validação, retentativa e foco. |
| CA-DS-03 | Verificado | Sidebar, abas, tabela, filtros, paginação e diálogos exercitados. Fluxos de teclado e foco, seis resoluções nos dois temas e retorno ao projeto verificados. |
| CA-DS-04 | Verificado | Catálogo acessível em desenvolvimento, guia dos 33 itens e HTTP 404 no servidor executando o build de produção. |
| CA-DS-05 | Parcial | Axe, teclado, foco, reflow, movimento reduzido, referências visuais e inspeção da árvore de acessibilidade concluídos. Anúncios com leitor de tela representativo pendentes. |
| CA-DS-06 | Verificado | Lint, formatação, tipos, Prisma, contrato OpenAPI, builds e 56 regressões da fundação aprovados. |
| CA-DS-07 | Verificado | Oito P1 autorizados conferidos no catálogo, com fluxos de navegação, filtragem, paginação, painel e confirmação exercitados. |

## Riscos, pendências e decisão

As referências visuais foram verificadas no Windows com Chromium. A validação assistiva do CA-DS-05 continua parcial. Permanecem abertas PEN-001 a PEN-005, a execução remota do GitHub Actions e a nova consulta de vulnerabilidades antes de publicação oficial.

**Parecer final:** build e regressões locais aprovados. Etapa 02 encaminhada para decisão humana, com a ressalva de acessibilidade registrada no CA-DS-05.

**STATUS: AGUARDANDO APROVAÇÃO DA ETAPA 02 — DESIGN SYSTEM.**
