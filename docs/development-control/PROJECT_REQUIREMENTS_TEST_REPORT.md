# Etapa 04 — Testes, regressões e qualidade

Execução local de 04/12/2026 em Windows, Node.js 24.22.3, pnpm 11.25.0, PostgreSQL 17.12, Chromium do Playwright, NestJS e Next.js em loopback. Contas e corpus de senhas fictícios serviram apenas às bases descartáveis.

## Contagem reconciliada

| Conjunto | Resultado na última execução válida | Evidência |
| --- | ---: | --- |
| Fundação | 56 aprovados | 43 unitários, nove HTTP, dois PostgreSQL e dois Playwright |
| Design System | 30 aprovados | Nove unitários e 21 Playwright, incluindo quatro referências visuais, contraste automatizado e regressão de interação |
| Autenticação e Segurança | 36 aprovados | 16 unitários, oito PostgreSQL e 12 Playwright (5 + 6 + 1 em bases separadas) |
| Projetos e Requisitos | 26 aprovados | 15 unitários/contrato, quatro PostgreSQL, cinco fluxos HTTP e um Chromium/axe, mais um cenário de performance |
| Total distinto | 148 aprovados | Baseline de 122 preservada e 26 novos |

As execuções válidas contabilizadas tiveram zero testes reprovados e zero ignorados. Tentativas anteriores foram registradas abaixo. Os casos do Design System e da Fundação conservam as expectativas. Apenas os caminhos/portas das cópias temporárias de E2E de identidade mudaram para preservar a instância anterior e isolar quotas.

## Comandos e resultados

| Verificação | Comando ou executor | Resultado |
| --- | --- | --- |
| Instalação e lockfile | `pnpm install --lockfile-only --offline --frozen-lockfile --ignore-scripts` | Passou para a resolução congelada offline. Sem reinstalação integral nem consulta remota de vulnerabilidades. |
| Lint, tipagem, formato | `pnpm lint`, `pnpm typecheck`, `pnpm format:check` | Passaram após formatação dos arquivos envolvidos. |
| Unidade | `pnpm test` | 74 aprovados, incluindo 15 da Etapa 04. |
| Integração HTTP da base | `pnpm test:integration` | Nove aprovados no reteste com rede em loopback autorizada. |
| PostgreSQL e E2E da base | `pnpm test:postgres`, `pnpm test:e2e` | Dois + dois aprovados. |
| Design System | `pnpm test:design-system:unit`, `pnpm test:design-system` | Nove + 21 aprovados. |
| Identidade PostgreSQL | `pnpm test:identity-schema` | Oito aprovados. |
| Identidade no Playwright | `playwright.identity.config.ts`, em três execuções isoladas nas portas 43520/43521 | 5 + 6 + 1 aprovados, incluindo sessão, convites, administração, fronteira HTTP local e métrica histórica. |
| Schema, migrations e drift | `pnpm db:validate`, `tests/projects/run-local.ps1 -Schema` | Prisma válido. Duas migrations aplicadas no banco novo; quatro testes passaram. `prisma migrate diff` retornou `No difference detected.` |
| Contrato, backend e tipos | `pnpm contracts:generate`, `pnpm contracts:check` | Passaram com NestJS, tsc, Prisma, geração e conferência do OpenAPI e dos tipos. |
| Frontend | `pnpm --filter @qa/web exec next build --webpack` | Passou, incluindo as três entradas de rota da Etapa 04. O build padrão via Turbopack retornou EACCES no worker local. |
| Inicialização local e saúde | `tests/projects/run-local.ps1` | NestJS e Next.js iniciaram. A URL `/api/v1/health` foi condição de prontidão da suíte e os fluxos HTTP passaram. |
| PRJ/REQ funcional e axe | `PLAYWRIGHT_BROWSERS_PATH=0` e `tests/projects/run-local.ps1` | Seis aprovados. Axe sem violações na lista de projetos nos temas claro/escuro a 390 px. Testado Enter para navegar até o cadastro. |
| Performance | `tests/projects/run-local.ps1 -Performance` | Um aprovado para o cenário inicial. Maior P95 de 70 ms. [Detalhes](PROJECT_REQUIREMENTS_PERFORMANCE_REPORT.md) |
| Auditoria atualizada de dependências | — | Pendente em HOM-11. A validação do lockfile não atualiza advisories. |

O PostgreSQL verificou catálogo de identidade, ausência das estruturas excepcionais, concorrência de nome ativo, preservação do código, escopo de árvore e requisitos e proteção append-only. Os fluxos com sessão exercitaram mudanças de perfil/vínculo, ADM sem vínculo, isolamento, 403/404, não propagação por equipe, proteção do principal, disputa de recuperação, arquivo, reativação, revisão de árvore, requisitos, histórico e matriz N/D.

Para TASK-SEC-L02 e L07, permanecem rastreados os cenários relevantes reexecutados de fronteira, origem/sessão, operações administrativas, concorrência e proteção da última administração. L05 e L06 mantêm o escopo de alterações de senha e taxonomia conforme o controle da Etapa 03. A execução das regressões não altera a classificação original dos seis critérios parciais.

## Tentativas e limites

- O sandbox retornou `EACCES` para a execução HTTP sem acesso a loopback. O reteste autorizado passou os nove casos.
- Na primeira execução em lote dos 12 Playwright da identidade, sete passaram e cinco atingiram quotas compartilhadas da massa. Cada grupo foi repetido com base nova e os 12 passaram.
- A primeira execução da Etapa 04 passou cinco cenários HTTP e não encontrou o Chromium na localização padrão. O reteste apontou o Playwright para o executável já instalado no workspace e os seis passaram.
- As quatro referências visuais reexecutadas são do Design System. O teste novo de PRJ/REQ é de acessibilidade automatizada, geometria móvel e um caminho de teclado. Ainda faltam referências específicas da aplicação, validação manual integral e tecnologia assistiva real. CA-DS-05 e CA-PRJ-16 permanecem parciais.
- A validação de migrations ocorreu em banco novo com sequência histórica aplicada desde o início. Uma migração de base populada com dados sintéticos anteriores continua sem evidência específica. A instância persistente anterior não foi alterada.

[Matriz dos 28 critérios](PROJECT_REQUIREMENTS_ACCEPTANCE_MATRIX.md) · [Testes da Etapa 04](../../tests/projects) · [Cobertura das operações](PROJECT_REQUIREMENTS_COVERAGE_MATRIX.md) · [Auditoria independente](PROJECT_REQUIREMENTS_AUDIT_REPORT.md)
