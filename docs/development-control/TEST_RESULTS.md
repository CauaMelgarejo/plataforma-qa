# Resultados da fundação

Data: 03/12/2026. Ambiente Windows, PowerShell 7.6.9, Node.js 24.22.3, pnpm 11.25.0, Vitest 4.1.12, Playwright 1.65.2 e PostgreSQL 17.12 descartável.

## Testes executados

| ID | Critérios | Comando | Resultado real e evidência |
|---|---|---|---|
| TEST-FUND-01/02 | 010–014 | `pnpm test` | 25 aprovados em 3 arquivos. Ambiente válido, inválido, ausente, erros internos, sanitização e validação central. Reteste após correção de glob de shell também passou. |
| TEST-FUND-03 | 003/007/008/010–012/014 | `pnpm test:integration` | 5 aprovados. Nest HTTP em loopback, 200, 404, CORS, cabeçalhos, Swagger local e fechado por padrão. O sandbox inicial retornou EACCES para loopback. O reteste autorizado fora dele passou. |
| TEST-FUND-04 | 005/006/013/014 | `pnpm test:postgres` | 2 aprovados. PostgreSQL 17.12 autenticado via SCRAM, banco `qa_platform_test`, credencial sem privilégios administrativos. Consulta real e falha controlada por credenciais inválidas. Servidor temporário encerrado. |
| TEST-FUND-05 | 002/003/009/013/014 | `pnpm test:e2e` | 2 aprovados com Playwright e Chromium v1255. Next e Nest reais, erro real de conexão recusada, PT-BR, status, foco, link de salto e origem interna ausente do HTML. |
| TEST-FUND-06 | 004/005/015–017 | `pnpm install --frozen-lockfile`, `pnpm peers check`, `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm db:validate`, `pnpm db:generate`, `pnpm contracts:check`, `pnpm build`, `pnpm audit` | Todos com saída 0 após correções. Quatro workspaces reconhecidos, tipos nos três pacotes e E2E, build Nest e Next com rota técnica dinâmica, OpenAPI sincronizado. Auditoria final informou zero vulnerabilidades conhecidas. |
| TEST-FUND-07 | 001/012/017–024 | Inventário, leitura de código, `Get-FileHash`, inspeção de exemplos e escopo | Quarenta e um originais preservados integralmente, e prefixo original de 750 bytes do README preservado. Somente os exemplos de ambiente constam da árvore. Sem SQL, sem implantação e sem publicação. Revisão de QA e validação cruzada dos 24 critérios. |

O smoke de `pnpm dev` recebeu HTTP 200 da API e da web, com o estado de API disponível na página. Os processos locais foram encerrados ao final.

Total da validação original por suíte: **34 aprovados, 0 reprovados e 0 ignorados**. Verificações estáticas e builds integram o gate sem acrescentar casos ao total.

## Falhas corrigidas e retestes

- Instalação inicial bloqueou builds de Prisma no pnpm. Adicionada allowlist de versões específicas de Prisma e engines; execução de Scarf desabilitada. Instalação congelada e geração Prisma aprovadas.
- ESLint 9 foi descontinuado. A tentativa inicial com ESLint 10 e o pacote de configuração padrão do Next revelou três peers incompatíveis. A troca pelos plugins diretos manteve o lint e removeu as incompatibilidades. `pnpm peers check` passou no lockfile final.
- A primeira auditoria mostrou um aviso alto em Effect ligado a Prisma e quatro moderados em glob/minimatch ligados ao Nest CLI. O Prisma passou a resolver Effect 3.22.1 no escopo de @prisma/config 7.10.1. O compilador padrão e tsc-watch substituíram o CLI para build e desenvolvimento. Auditoria, compilação, contrato, geração Prisma e testes passaram no lockfile revisado.
- O glob de exclusão do Vitest estava sem aspas. A revisão detectou possível expansão em Bash. A correção preserva o padrão completo. A suíte unitária continuou com os 25 testes esperados. A revisão também ajustou o banco de exemplo e incluiu arquivos .mjs no lint.
- O primeiro smoke de `pnpm dev` revelou que o Next 16.5 gerava um novo `AGENTS.md` automaticamente. A geração foi desabilitada para preservar a governança existente. Builds, dois testes Chromium e o segundo smoke de desenvolvimento passaram, com HTTP 200 e estado de saúde na web, sem gerar o arquivo.

## Verificações pendentes ou não aplicáveis

- Execução remota no GitHub Actions pendente de checkout oficial e autorização. O workflow está preparado e sua sintaxe YAML passou na verificação de formatação.
- Aplicação de migrations não aplicável. O schema Prisma tem datasource PostgreSQL e gerador, sem modelos ou arquivos SQL de migration.
- Carga, disponibilidade mensal, backup/restauração e homologação de segurança do produto ficam para os ambientes autorizados das etapas correspondentes.

## Remediação CA-FUND-010 — 03/12/2026

| Verificação | Evidência |
|---|---|
| Regra de regressão antes da correção | `pnpm --filter @qa/api exec vitest run src/api.integration.test.ts -t 'preserva a rejeição 415'` retornou saída 1. Esperado 415, recebido 500. O logger usou nível `error`. |
| Suíte unitária | `pnpm test` passou com 43, incluindo 18 casos novos. |
| Integração HTTP | `pnpm test:integration` passou com 9, incluindo 4 casos novos. O parser real devolveu 400, 413 e 415. O 415 foi registrado em nível `log`. O 500 inesperado manteve nível `error` e envelope sanitizado. |
| PostgreSQL e navegador | `pnpm test:postgres` e `pnpm test:e2e` passaram com 2 casos cada, utilizando PostgreSQL descartável e Chromium local. |
| Verificações complementares | Instalação congelada offline, peers, lint, formatação, tipagem, schema e geração Prisma, contrato OpenAPI e ambos os builds passaram. `pnpm dev` confirmou HTTP 200 da web e da saúde da API. |
| Auditoria online | Não executada nesta remediação, conforme a restrição de acesso remoto. O lockfile preserva o grafo da auditoria anterior. |

A reexecução totalizou **56 aprovados, 0 reprovados e 0 ignorados**. Foram adicionados 22 casos aos 34 existentes. [Evidência completa e revisão independente](FOUNDATION_REMEDIATION_REPORT.md).


## Aceite humano do GATE 04 — 03/12/2026

O responsável reconheceu os 56 testes aprovados do relatório de remediação e aprovou a Etapa 01 com ressalvas. Esse registro é uma decisão de aceite, sem nova execução de testes. A verificação offline de dependências não atualiza os avisos de vulnerabilidade. Uma nova consulta fica exigida antes da publicação oficial. Execução remota do GitHub Actions ainda pendente. [Aprovação formal](APPROVALS.md)
