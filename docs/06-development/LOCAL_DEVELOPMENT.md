# Execução local da fundação

Use o Node.js fixado em `.node-version` (24.22.3) e o pnpm indicado em `package.json` (11.25.0). Execute os comandos na pasta `Plataforma_QA`.

## Inicializar a web e a API

1. Execute `pnpm install --frozen-lockfile`.
2. Copie `apps/web/.env.example` para `apps/web/.env.local` e `apps/api/.env.example` para `apps/api/.env`. Esses arquivos locais são ignorados pelo Git.
3. Execute `pnpm dev`. Web em `http://127.0.0.1:3000`, API em `http://127.0.0.1:3001/api/v1/health`.

`API_BASE_URL` é a origem completa da API consumida pelo servidor Next.js. Configure a mesma porta em `API_PORT` na API. `API_HOST` é o endereço de escuta, com padrão `127.0.0.1`. `API_CORS_ORIGINS` é opcional e consiste em origens HTTP(S) exatas, separadas por vírgula. O consumo web padrão é feito pelo servidor Next. Configure `API_OPENAPI_ENABLED=true` para habilitar `/api/docs` e `/api/openapi.json` quando a API estiver em desenvolvimento ou teste. Se um valor obrigatório para a conexão web estiver ausente ou inválido, a página indica API indisponível.

## Verificações

| Comando | Verificação |
|---|---|
| `pnpm lint` e `pnpm format:check` | Lint e formatação dos arquivos de implementação. |
| `pnpm typecheck` | Geração Prisma e verificação TypeScript estrita dos aplicativos, contratos e E2E. |
| `pnpm db:validate` e `pnpm db:generate` | Validação do schema PostgreSQL e geração do cliente Prisma. |
| `pnpm contracts:generate` | Regera o documento OpenAPI do NestJS e os tipos consumidos pela web. |
| `pnpm contracts:check` | Compara os artefatos versionados com uma geração nova. |
| `pnpm test` e `pnpm test:integration` | Testes unitários e integração HTTP real do NestJS. |
| `pnpm test:postgres` | Teste de integração com PostgreSQL isolado. |
| `pnpm build` | Builds Next.js e NestJS. |
| `pnpm exec playwright install chromium` e `pnpm test:e2e` | Após o build, instala o navegador e testa Next.js e NestJS reais. Usa as portas locais 43110 a 43113. |
| `pnpm audit` | Verificação do grafo de dependências no registro npm. |

## PostgreSQL e migrations

Use uma instância local PostgreSQL autorizada e um banco descartável terminado em `_test`, por exemplo `qa_platform_test`. Defina `DATABASE_URL` com credencial de escopo restrito em `apps/api/.env` ou no ambiente do processo. O teste de integração aceita loopback (`127.0.0.1`, `localhost` ou `::1`) e executa consultas somente leitura. A indisponibilidade ou ausência do banco deve ser registrada como bloqueio do teste de conexão.

A fundação contém o datasource PostgreSQL e o gerador Prisma. Quando uma etapa aprovar entidades, gere a migration com `pnpm --filter @qa/api exec prisma migrate dev --create-only --name <nome>` em banco de desenvolvimento descartável. Revise o SQL antes de versionar a migration e testar sua aplicação. O CI aplica exclusivamente migrations presentes no checkout em seu serviço PostgreSQL efêmero. Qualquer implantação definitiva segue o gate próprio de infraestrutura.
