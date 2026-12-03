# Planejamento da Etapa 02 — Design System

**Data:** 03/12/2026  
**Estado:** análise concluída. Proposta para aprovação humana antes da implementação.

## Diagnóstico e requisitos

A fundação aprovada com ressalvas fornece Next.js 16.5, React 19.3, TypeScript estrito, Tailwind 4.3, configuração inicial shadcn/ui com aliases e Lucide. A página técnica em pt-BR é renderizada no servidor, usa texto e ícone para o estado da API e oferece link de salto. `globals.css` define fundo, texto, superfície e linha, adota a preferência de tema do sistema e usa `system-ui`. Ainda faltam biblioteca de componentes, tokens semânticos completos, catálogo e suíte própria de UI. O checkout Git oficial permanece por confirmar. [Implementação](FOUNDATION_REPORT.md) · [Auditoria](FOUNDATION_AUDIT_REPORT.md) · [Remediação e regressões](FOUNDATION_REMEDIATION_REPORT.md)

A análise cruzou AGENTS, UX, arquitetura, plano oficial, aprovação do GATE 04, rastreabilidade e as especificações dos 22 módulos, com revisão independente do recorte e da arquitetura. A interface deve ser própria, profissional e minimalista, em português-BR, com ambos os temas, prioridade para desktop, responsividade e movimento discreto. A composição deverá mostrar sidebar recolhível, contextos global e por projeto, abas internas, filtros agrupados e retorno preservando aba, filtro, página e posição em exemplos sintéticos. Os itens de navegação virão do consumidor e a autorização ficará para os módulos apropriados. [UX](../03-design/UX.md) · [Arquitetura](../04-architecture/ARCHITECTURE.md) · [Escopo](../01-product/SCOPE.md) · [Plano oficial](../06-development/DEVELOPMENT_PLAN.md) · [Rastreabilidade funcional](../05-quality/TRACEABILITY.md) · [Aprovação](APPROVALS.md)

Referências conceituais: organização de projetos do Linear, leitura de execução do TestRail, agrupamento de filtros do Jira e contexto de consulta do Azure DevOps. A composição, a marca e os textos serão próprios. [Linear](https://linear.app/docs/projects) · [TestRail](https://support.testrail.com/hc/en-us/articles/32784099933844-Best-Practices-Guide-Test-Runs-and-Results) · [Jira](https://support.atlassian.com/jira-software-cloud/docs/filter-work-items/) · [Azure DevOps](https://learn.microsoft.com/en-us/azure/devops/project/navigation/filter-basics?view=azure-devops)

## Alternativas de identidade visual

**A — Verde-petróleo**, recomendada, dá continuidade aos neutros da fundação. **B — Índigo sobre ardósia** oferece uma base mais fria e mantém visualmente distintos o destaque institucional e os estados semânticos. As duas alternativas são candidatas. A paleta oficial, o nome e a marca seguem sujeitos a validação humana. [Registro oficial](../06-development/DECISIONS.md)

| Papel | A claro / escuro | B claro / escuro |
|---|---|---|
| Fundo e texto | #F8FAF9 / #18221E · #131916 / #F0F5F1 | #F8F9FC / #172033 · #121622 / #F1F3FC |
| Superfície e texto secundário | #FFFFFF / #485851 · #1B2420 / #BCCBC2 | #FFFFFF / #4B5870 · #1C2435 / #BBC7E0 |
| Contorno interativo | #62776C · #778E81 | #697694 · #7F8EAE |
| Ação e texto da ação | #145C46 / #FFFFFF · #8BE0B7 / #10271D | #344C9A / #FFFFFF · #AFC1FF / #161E37 |
| Foco | #176B50 · #8BE0B7 | #3E5BB8 · #AFC1FF |

| Papel semântico | Claro, texto / fundo | Escuro, texto / fundo |
|---|---|---|
| Sucesso | #146246 / #E5F6EC | #9EE3BB / #172F24 |
| Atenção | #704800 / #FFF2D1 | #F8D38A / #332718 |
| Erro | #9A263A / #FDECF0 | #FFC0CA / #3A2028 |
| Informação | #254E95 / #EAF1FF | #B9CEFF / #1E2B49 |

Na triagem sRGB, a opção A obteve texto/fundo de 15,57:1 e 16,16:1, e texto sobre ação de 7,93:1 e 10,11:1. Na B, os pares equivalentes ficaram em 15,45:1 e 16,30:1, e 7,94:1 e 9,33:1. Os pares semânticos computados ficaram entre 6,54:1 e 10,16:1. Esses números se aplicam aos pares calculados. Estados e superfícies renderizados exigem nova medição. [Contraste WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum)

| Dimensão | Proposta |
|---|---|
| Tipografia e hierarquia | Começar com `system-ui`. Instrument Sans é candidata se houver aprovação de marca, validação de licença e disponibilização local. Escala proposta em px de corpo/entrelinha: 12/16, 14/20, 16/24, 20/28, 24/32 e 32/40. Corpo padrão 14 px. Números tabulares onde houver séries ou duração. |
| Espaçamento | Base de 4 px com 2/4/8/12/16/20/24/32/40/48. Usar 16–24 entre grupos e 8–12 entre itens próximos. |
| Bordas, raios e sombras | Linha base de 1 px, raios 4/8/12 px e pílula para badges. Duas sombras discretas para flutuação e sobreposição. |
| Ícones e densidade | Lucide em 16/20/24 px. Separar o tamanho do símbolo da área de acionamento. Propor linhas de tabela de 40 px na densidade padrão e 32 px na compacta, com controles alcançáveis em telas estreitas. |
| Estados e movimento | Padrão, hover, foco, ativo, selecionado, desabilitado, leitura, inválido e busy. Usar texto ou outro sinal além da cor. Indicador sugerido de 2 px com afastamento de 2 px. Transições de 120–180 ms e até 220 ms em sobreposições úteis, com alternativa sob movimento reduzido. |

## Arquitetura e temas

Usar valores brutos para escalas, papéis semânticos para escolhas de interface e tokens de componente apenas quando necessários. Expor papéis com variáveis CSS e Tailwind, reutilizar `components.json`, aliases, Lucide e os tokens técnicos. Contratos dos primitivos conservam semântica HTML. Composições recebem props controladas e mantêm fixtures fora das interfaces públicas. Concentrar interatividade nas menores fronteiras cliente possíveis. Hooks e utilitários compartilhados entram quando houver reuso real. [Temas shadcn/ui](https://ui.shadcn.com/docs/theming)

O tema inicial segue o sistema. Se o responsável aprovar seletor, propor Sistema, Claro e Escuro com persistência local, fallback e aplicação sem flash perceptível ou divergência de hidratação. Testar troca, reload e alteração do sistema. A integração proposta começa isolada no catálogo. Mudanças no layout global ou na página de saúde dependem de necessidade demonstrada e autorização correspondente.

Começar em `apps/web`, único consumidor atual. Extrair `packages/ui` quando um segundo consumidor concreto justificar contrato público, versionamento, fontes CSS e teste de distribuição. A extração imediata acrescentaria build, exports e manutenção sem consumidor adicional.

| Ação futura prevista | Caminho | Finalidade |
|---|---|---|
| Criar | `apps/web/src/styles/design-tokens.css` | Tokens e escopo dos temas. |
| Criar | `apps/web/src/components/{ui,forms,data,navigation,feedback,layouts}/` | Somente os grupos necessários ao recorte aprovado. |
| Criar se houver reuso | `apps/web/src/hooks/`, `apps/web/src/lib/ui/` | Estado de tema, utilitário de classes e comportamento reaproveitado. |
| Criar | `apps/web/src/app/design-system/page.tsx`, `apps/web/src/design-system/` | Catálogo técnico local, roteiro e fixtures sintéticas. |
| Criar | `tests/design-system/` e configs independentes de teste | Suites de UI, fixtures e comparações visuais. |
| Alterar se aprovado | `apps/web/src/app/globals.css`, manifestos e `pnpm-lock.yaml` | Integração de tokens compatíveis e dependências/scripts aprovados. |

[Inventário completo de 54 componentes e estruturas](DESIGN_SYSTEM_COMPONENT_INVENTORY.md)

## Catálogo e dependências

| Opção | Benefícios | Compatibilidade, testes e manutenção |
|---|---|---|
| **Next.js local, recomendado** | Usa o runtime, tema, CSS e aliases reais. Permite testar interações, screenshots e isolamento produtivo com Playwright. | Reutiliza a stack. Exige manter exemplos e impedir acesso ao catálogo produtivo. Propor guarda server-side dinâmica com 404 antes de carregar exemplos em produção, execução em loopback e porta separada dos E2E da fundação. Fixtures sintéticas ficam restritas à demonstração. |
| **Storybook com `@storybook/nextjs-vite`** | Stories isoladas, controles, documentação, testes de interação e addon de acessibilidade. | A documentação indica Next ≥15 e Vite ≥5. Validar React 19, Tailwind 4, aliases, RSC e peers em prova posterior autorizada. Adiciona pacotes, scripts e segundo pipeline de build, além da curadoria das stories. Reavaliar com necessidade de catálogo independente ou segundo consumidor. [Storybook Next/Vite](https://storybook.js.org/docs/get-started/frameworks/nextjs-vite) · [Acessibilidade no Storybook](https://storybook.js.org/docs/writing-tests/accessibility-testing) |

Reusar React, Next, Tailwind, Lucide, Vitest e Playwright. Candidatas sob validação e aprovação: primitives shadcn por componente, `@axe-core/playwright`, utilitários `clsx`, `tailwind-merge` e `class-variance-authority` quando o padrão aprovado exigir, e `@testing-library/react` com ambiente DOM apenas para unitários de renderização que o justifiquem. Uma biblioteca de gráficos, calendário rico, drag-and-drop ou serviço externo de screenshots fica fora do núcleo inicial.

## Acessibilidade e estratégia de testes

Alvo WCAG 2.2 AA para a superfície aprovada. Verificar contraste 4,5:1 para texto comum e 3:1 para texto grande e elementos não textuais aplicáveis. Incluir semântica, foco visível e não encoberto, teclado sem armadilhas, nomes, valores e rótulos, associação de erros, anúncios de status, alternativas à cor e ao arraste, movimento reduzido e reflow a 320 pixels CSS. Diálogos devem verificar foco inicial, contenção, Escape e restauração. Restringir scroll horizontal a contêineres de conteúdo bidimensional que o exijam. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

| Camada | Evidência a produzir depois da aprovação |
|---|---|
| Unitário e interação | Estados controlados, teclado, botões, associação de mensagens, foco e callbacks. Suíte separada da execução Vitest da API. |
| Integração | Formulário, sidebar/abas, diálogo e tabela com fixtures identificadas. Validar retorno preservando filtros, paginação e posição quando essa composição for liberada. |
| E2E | Catálogo real em desenvolvimento e 404 em produção. Claro/escuro, movimento reduzido, teclado e larguras de 320, 768 e 1440 px CSS. |
| Acessibilidade | Checker axe candidato e verificação manual com teclado e leitor de tela representativo, como NVDA/Chromium. Registrar resultados por critério e limitações. [Acessibilidade no Playwright](https://playwright.dev/docs/accessibility-testing) |
| Regressão visual | Fixar browser, sistema, fontes, dados, idioma, escala e movimento. Capturar estados selecionados por tema/largura. Aprovar diferenças antes de atualizar imagens de referência. [Comparações visuais no Playwright](https://playwright.dev/docs/test-snapshots) |
| Fundação | Preservar os 56 testes existentes: 43 unitários, 9 HTTP, 2 PostgreSQL e 2 E2E. Reexecutar testes, lint, formatação, tipos, builds e OpenAPI aplicáveis. Conferir o link de salto como primeiro foco por Tab e o encaminhamento de Enter ao conteúdo. |

## Backlog, critérios e responsabilidades

| Ordem | Tarefa e prioridade | Responsável proposto | Critério de aceite proposto |
|---|---|---|---|
| 1 | TASK-DS-01 — tokens e temas, P0 após aprovação visual | UX/UI e arquitetura frontend | **CA-DS-01.** Tokens documentados, pares renderizados validados e temas estáveis. Se houver seletor, verificar escolha e recarga. |
| 2 | TASK-DS-02 — controles e feedback, P0 após 01 | Frontend React/Tailwind e acessibilidade | **CA-DS-02.** Primitivos atendem aos estados e aceites P0 do inventário, com rótulos, mensagens, foco e teclado. |
| 3 | TASK-DS-03 — sidebar, abas, diálogo e tabela, P0 base após 02 | Arquitetura frontend e UX/UI | **CA-DS-03.** Composições mínimas operáveis por teclado, com semântica e foco preservados. Exemplo de retorno de contexto ligado ao recorte P1 aprovado. |
| 4 | TASK-DS-04 — catálogo e guia, P0 após 02 e 03 | Frontend e documentação | **CA-DS-04.** Estados dos componentes aprovados demonstráveis nos dois temas com fixtures identificadas. Catálogo retorna 404 em execução produtiva. |
| 5 | TASK-DS-05 — QA e acessibilidade, P0 transversal | QA Sênior e revisão independente de acessibilidade | **CA-DS-05.** Evidências dos critérios WCAG 2.2 AA aplicáveis às superfícies da etapa. **CA-DS-06.** Gates técnicos e regressões da fundação executados e registrados. |
| 6 | TASK-DS-06 — composições avançadas e contratos especializados, P1 seletivo após 03 | UX/UI e frontend, com revisão de QA | **CA-DS-07.** Itens P1 selecionados atendem ao próprio aceite. Estruturas especializadas ficam como especificações documentais nesta etapa. |

O responsável decide identidade, recorte e gate. A coordenação distribui arquivos e resolve dependências. UX/UI especifica e revisa variantes, arquitetura e frontend mantêm os contratos, e QA e acessibilidade validam de forma independente. Executar em ordem 01 → 02 → 03, preparando 04 junto aos primeiros componentes. Rodar 06 somente para itens P1 expressamente aprovados e finalizar 05 sobre o recorte entregue. [Matriz de rastreabilidade](REQUIREMENTS_TRACEABILITY.md) · [Quadro de tarefas](TASK_BOARD.md)

## Riscos, dependências e decisões humanas

| Risco ou dependência | Tratamento proposto |
|---|---|
| Marca e tema ainda em avaliação | Aprovar uma candidata provisória, tipografia e comportamento do tema. Validar os estados renderizados. |
| Regressão de foco, CSS global ou hidratação | Isolar catálogo, preservar aliases e tokens e rodar os 56 testes existentes. |
| Exposição indevida de catálogo e fixtures | Guarda server-side, execução local e prova de 404 produtivo. |
| Crescimento do grafo e divergência de snapshots | Aprovar cada dependência nova, fixar ambiente e revisar imagens antes de atualizá-las. |
| Antecipação de domínio | Implementar apenas UI aprovada com contratos controlados e exemplos isolados. Adiar estruturas funcionais e os P1 não aprovados. |
| Checkout, CI remoto e publicação | Registrar validações locais e pendências separadamente. PEN-001 a PEN-005 continuam abertas. |

**Decisões para aprovar o planejamento**

1. Selecionar identidade candidata e tipografia provisória.
2. Definir modo de tema inicial e inclusão ou adiamento de seletor manual.
3. Aprovar P0 e enumerar os P1 incluídos, inclusive composições de filtros, contexto e upload visual quando desejadas.
4. Aprovar catálogo Next local ou autorizar prova de Storybook, assim como o recorte de dependências candidatas e organização em `apps/web`.
5. Aprovar CA-DS-01 a CA-DS-07, o alvo WCAG 2.2 AA delimitado à etapa e o protocolo de regressão dos 56 casos existentes.

Login, autenticação, cadastro, ACL, projetos, requisitos, cenários, ciclos, execuções, bugs, retestes, Kanban funcional, dashboards com dados reais, indicadores, relatórios e integrações ficam nos seus módulos. A proposta não requer tabelas, endpoints funcionais ou publicação.

**STATUS: AGUARDANDO APROVAÇÃO DO PLANEJAMENTO DA ETAPA 02 — DESIGN SYSTEM.**
