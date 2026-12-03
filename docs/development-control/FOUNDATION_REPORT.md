# Relatório de implementação — Etapa 01, Fundação Técnica

**Data:** 03/12/2026  
**Estado:** fundação implementada e validada localmente. GATE 04 aguarda aceite humano.

## Resumo executivo

O GATE 02 foi autorizado em 03/12/2026. A entrega fornece um workspace pnpm executável, uma página técnica em português-BR, API Nest versionada, contrato OpenAPI gerado, Prisma configurado para PostgreSQL e verificações reproduzíveis. Três agentes especializados contribuíram com API, frontend e qualidade/CI. O trabalho de integração e a revisão final verificaram as interfaces em comum e os limites da etapa.

## Alterações e versões

| Área | Entrega |
|---|---|
| Raiz | package.json, pnpm-workspace.yaml, pnpm-lock.yaml, .node-version, .gitignore, .gitattributes, configurações TypeScript, ESLint, Prettier e Playwright. |
| API | apps/api com bootstrap, módulo técnico de saúde, configuração Zod, filtro de erros, cabeçalhos Helmet, logs JSON, OpenAPI, exemplo de ambiente, scripts, schema Prisma, cliente PostgreSQL e testes. |
| Web | apps/web com Next App Router, configuração Tailwind/shadcn, ícones Lucide, layouts mínimos e página técnica com leitura server-only a cada requisição. |
| Contrato | packages/contracts com OpenAPI JSON, tipos gerados e tipo HealthResponse, além da verificação de sincronização em scripts/contracts.mjs. |
| Testes e CI | testes unitários, HTTP, PostgreSQL e Chromium. Workflow .github/workflows/ci.yml com permissões de leitura, PostgreSQL efêmero, referências de actions e imagem fixadas por SHA e execução condicional de migrations. |
| Documentação | README ampliado por apêndice. Guia de desenvolvimento e registros da fundação criados ou atualizados. Os 41 demais originais preservaram o hash. Os 750 bytes originais do README também preservaram o hash. |

- Runtime e aplicações: Node.js 24.22.3, pnpm 11.25.0, TypeScript 5.9.3, Next.js 16.5.0, React/DOM 19.3.1, Tailwind 4.3.5, Lucide 1.86.0, NestJS 11.2.12, Swagger 11.4.8, Zod 4.6.7, Helmet 8.3.0.
- Persistência e contratos: PostgreSQL 17.12, Prisma/Client/adapter-pg 7.10.1, pg 8.23.1, openapi-typescript 7.13.0.
- Verificações: Vitest 4.1.12, Playwright 1.65.2, Chromium v1255, ESLint 10.16.0, typescript-eslint 8.74.0, Prettier 3.10.1.
- A instalação revelou que ESLint 9 chegou ao fim de suporte. ESLint 10 e plugins diretos do Next e React Hooks mantêm a verificação com peers compatíveis. Para remover quatro avisos transitivos do Nest CLI, a API passou a compilar com TypeScript e usa tsc-watch 7.2.1 somente no desenvolvimento. Para corrigir o quinto aviso, a dependência transitiva Effect foi fixada em 3.22.1, restrita a @prisma/config@7.10.1. As três decisões preservam a stack e foram verificadas no lockfile final.

## Testes e revisão técnica

A última passagem de cada suíte totaliza **34 testes aprovados**, sem reprovações ou ignorados. Foram executados lint, formatação, tipagem, builds, instalação congelada, auditoria npm, validação e geração Prisma e teste de sincronismo OpenAPI. [Comandos, ambiente, evidências e retestes](TEST_RESULTS.md).

O comando documentado `pnpm dev` iniciou os dois aplicativos localmente. O endpoint `GET /api/v1/health` confirmou HTTP 200 com `{"status":"ok"}`. A web real mostrou o retorno e o estado de indisponibilidade no Chromium. A página apresentou idioma pt-BR, elemento de status e navegação por teclado com salto para o conteúdo. A conexão de banco foi verificada separadamente com PostgreSQL 17.12 real por loopback, autenticação SCRAM, usuário sem privilégios administrativos e consulta `SELECT 1`. O teste negativo confirmou falha de conexão com credenciais inválidas. A instância descartável foi encerrada.

### Segurança

- A API usa escuta loopback por padrão, origens exatas quando CORS está habilitado e Swagger opt-in em ambiente não produtivo e bind loopback.
- As respostas de erro têm código e mensagem em português-BR. Status, método, rota registrada e duração compõem o log básico. Os testes verificaram ausência de stack e conteúdo sensível, cabeçalhos, política de origem e documentação fechada por padrão.
- O cliente de saúde roda no servidor Next, com timeout, sem cache e sem seguir redirecionamentos. O E2E verificou que seu endereço interno não aparece no HTML.
- Os únicos arquivos de ambiente de trabalho encontrados são os exemplos versionáveis. O PostgreSQL local usou credenciais efêmeras fora do workspace. As credenciais do workflow são ilustrativas e limitadas ao serviço descartável do job.
- A auditoria final do npm retornou **zero vulnerabilidades conhecidas**. Os scripts de instalação permitidos pelo pnpm estão limitados às versões Prisma aplicáveis. A inspeção incluiu CA, dependências, revisão defensiva e integridade documental. A homologação de segurança anterior à publicação pertence à entrega operacional futura.

## Rastreabilidade e critérios de aceite

Os requisitos desta etapa são as necessidades técnicas do prompt mestre §11. Os CA abaixo vêm da §19. Os vínculos das regras RN e dos critérios funcionais aprovados estão na [matriz oficial](../05-quality/TRACEABILITY.md). A implementação funcional fica em seus gates próprios.

| Critério | Tarefa | Resultado e evidência |
|---|---|---|
| CA-FUND-001 | TASK-FUND-01 | Atendido. Workspace, scripts e guia de execução local. |
| CA-FUND-002 | TASK-FUND-04 | Atendido. Next compilado e inicializado no Playwright. |
| CA-FUND-003 | TASK-FUND-02 | Atendido. Nest compilado e inicializado nas integrações HTTP e E2E. |
| CA-FUND-004 | TASK-FUND-01 | Atendido. TypeScript estrito na API, web, contratos e E2E. |
| CA-FUND-005 | TASK-FUND-03 | Atendido. Schema PostgreSQL válido e cliente Prisma gerado. |
| CA-FUND-006 | TASK-FUND-03 | Atendido localmente. Dois testes com PostgreSQL 17.12 e conta de teste restrita. |
| CA-FUND-007 | TASK-FUND-02 | Atendido. API v1, UI/JSON OpenAPI quando habilitados, geração e comparação. |
| CA-FUND-008 | TASK-FUND-02 | Atendido. Health 200, corpo real verificado. |
| CA-FUND-009 | TASK-FUND-04 | Atendido. Web consulta a API real e mostra indisponibilidade quando a conexão é recusada. |
| CA-FUND-010 | TASK-FUND-02 | Atendido. Erros normalizados, testes HTTP de 404 e casos unitários de erro inesperado. |
| CA-FUND-011 | TASK-FUND-02 | Atendido. Exemplos, guia, validação de ambiente e estado web degradado. |
| CA-FUND-012 | TASK-FUND-02/06 | Atendido na inspeção local. Exemplos e dados efêmeros, sem credencial real no projeto. |
| CA-FUND-013 | TASK-FUND-05 | Atendido. Vitest e Playwright configurados e executados. |
| CA-FUND-014 | TASK-FUND-05 | Atendido. Testes com HTTP, navegador e PostgreSQL reais. |
| CA-FUND-015 | TASK-FUND-05 | Atendido. Execução local e resultados registrados. |
| CA-FUND-016 | TASK-FUND-05 | Atendido. Builds Nest e Next passaram. |
| CA-FUND-017 | TASK-FUND-05 | Atendido quanto à preparação. Workflow inspecionado e formatado; execução no GitHub pendente. |
| CA-FUND-018 | TASK-FUND-06 | Atendido. Baseline preservada, inclusive o prefixo original do README. |
| CA-FUND-019 | TASK-FUND-06 | Atendido. Estado, aprovações, resultados e continuidade registrados. |
| CA-FUND-020 | TASK-FUND-06 | Atendido. Árvore e contratos contêm somente a fundação. |
| CA-FUND-021 | TASK-FUND-06 | Atendido. PEN-001 a PEN-005 seguem abertas. |
| CA-FUND-022 | TASK-FUND-06 | Atendido. Alterações e testes locais. |
| CA-FUND-023 | TASK-FUND-06 | Atendido. Revisão independente, inspeção da árvore, hashes e vínculo de cada CA. |
| CA-FUND-024 | TASK-FUND-06 | Atendido. Limites de CI, Git, migrations e metas futuras registrados. |

As tarefas TASK-FUND-01 a 06 têm implementação e verificação local registradas. A conclusão formal da etapa está no GATE 04.

## Pendências e aceite

- Confirmar o checkout oficial. A pasta compartilhada continua sem metadados Git. A execução real de GitHub Actions depende do checkout e da autorização de trabalho remoto.
- O fluxo de migrations está preparado. A aplicação de migrations é não aplicável nesta etapa porque o schema técnico começa sem entidades nem SQL versionado.
- Metas de carga, disponibilidade, backup e restauração e homologação completa de segurança exigem ambientes e dados representativos em etapas posteriores.
- PEN-001 hospedagem, PEN-002 implantação, PEN-003 separação física, PEN-004 armazenamento de evidências e PEN-005 retenção de evidências seguem abertas.
- Próxima atividade permitida: revisão e aceite humano da Etapa 01. A Etapa 02 exige autorização específica.

[Aprovações](APPROVALS.md) · [Plano aprovado](IMPLEMENTATION_PLAN.md) · [Guia local](../06-development/LOCAL_DEVELOPMENT.md)
