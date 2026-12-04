# Execução local da fundação

Use o Node.js fixado em `.node-version` (24.22.3) e o pnpm indicado em `package.json` (11.25.0). Execute os comandos na pasta `Plataforma_QA`.

## Inicializar a web e a API

1. Execute `pnpm install --frozen-lockfile`.
2. Copie `apps/web/.env.example` para `apps/web/.env.local` e `apps/api/.env.example` para `apps/api/.env`. Esses arquivos locais são ignorados pelo Git.
3. Execute `pnpm dev`. Web em `http://127.0.0.1:3000`, API em `http://127.0.0.1:3001/api/v1/health`.

`API_BASE_URL` é a origem completa da API consumida pelo servidor Next.js. Configure a mesma porta em `API_PORT` na API. `API_HOST` é o endereço de escuta, com padrão `127.0.0.1`. `API_CORS_ORIGINS` é opcional e consiste em origens HTTP(S) exatas, separadas por vírgula. O consumo web padrão é feito pelo servidor Next. Configure `API_OPENAPI_ENABLED=true` para habilitar `/api/docs` e `/api/openapi.json` quando a API estiver em desenvolvimento ou teste. Se um valor obrigatório para a conexão web estiver ausente ou inválido, a página indica API indisponível.

## Verificações

Selecione os comandos abaixo conforme o [nível de validação](../05-quality/TEST_STRATEGY.md#níveis-de-validação). A suíte completa se aplica ao Nível 4. Registre os resultados e amplie a seleção se surgirem falhas ou dependências afetadas.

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

Os ensaios de Projetos, Requisitos e CASE usam [`tests/projects/run-local.ps1`](../../tests/projects/run-local.ps1) com PostgreSQL descartável em loopback. A opção `-Schema` verifica integridade e drift. A role de runtime precisa de inserção nos catálogos CASE durante a criação de projetos, pois o trigger inicializa os valores padrão. O histórico de CASE exige somente leitura e inserção. A substituição transacional de passos usa DELETE limitado à tabela de passos; cenários e vínculos históricos continuam protegidos.

A fundação contém o datasource PostgreSQL e o gerador Prisma. Quando uma etapa aprovar entidades, gere a migration com `pnpm --filter @qa/api exec prisma migrate dev --create-only --name <nome>` em banco de desenvolvimento descartável. Revise o SQL antes de versionar a migration e testar sua aplicação. O CI aplica exclusivamente migrations presentes no checkout em seu serviço PostgreSQL efêmero. Qualquer implantação definitiva segue o gate próprio de infraestrutura.

## Identidade — Etapa 03

Configure a API e a web pelas chaves descritas nos arquivos `.env.example`. Use a mesma `AUTH_ORIGIN` pública exata e chave aleatória de serviço `AUTH_BFF_KEY` nos dois processos. Configure `AUTH_TOKEN_KEY` com uma chave independente, somente na API. Ambas usam 32 bytes codificados em Base64URL. Nenhum segredo entra nas variáveis públicas do Next ou nos argumentos do bootstrap.

Separe a credencial que aplica a migration da credencial de runtime. Para o ensaio local, o runtime precisa de leitura do catálogo, leitura e inserção na auditoria, e leitura, inserção e atualização nas tabelas operacionais. Evite conceder UPDATE, DELETE ou TRUNCATE sobre auditoria e qualquer escrita sobre o catálogo. A conexão do cliente roda em UTC. A configuração local representa uma origem de limitação em uma instância Nest. Atribuição de origem por proxy e coordenação entre réplicas devem ser validadas no desenho de implantação.

O comando `pnpm --filter @qa/api auth:bootstrap-admin` exige o backend compilado, sessão interativa, operador na lista `AUTH_BOOTSTRAP_OPERATORS`, `AUTH_BOOTSTRAP_DATABASE` igual ao banco local autorizado e base offline válida. A senha é lida sem eco. O comando não é mecanismo de recuperação de administração histórica.

Para os testes da Etapa 03, aplique `pnpm --filter @qa/api exec prisma migrate deploy` em PostgreSQL descartável com endereço literal 127.0.0.1 e banco no padrão `qa_identity_<12 hexadecimais>`. Exporte `QA_IDENTITY_TEST_DATABASE_URL` para esse banco. Execute `pnpm test:identity-schema` para a migration. Use `pnpm --filter @qa/api exec vitest run src/auth/session-limits.integration.test.ts` para verificar sessões. Para os testes de administração e para os E2E, use bancos recém-migrados distintos. A suíte administrativa é `src/administration/administration.postgres.integration.test.ts`.

Após o build, o fixture `node tests/identity/prepare-fixtures.mjs` cria dados fictícios, corpus sintético e diretório de captura sob `QA_IDENTITY_FIXTURE_DIR` privativo no temporário do sistema. Configure `AUTH_CAPTURE_DIR` para a subpasta `delivery`, e `AUTH_CORPUS_MANIFEST` e `AUTH_CORPUS_MANIFEST_SHA256` para o manifesto gerado e seu SHA-256. Para o ensaio use diretório Windows sob ACL restrita à conta de teste; a configuração POSIX é privada. Execute `pnpm test:identity:e2e`, que inicia web e API em 127.0.0.1 nas portas 43220 e 43221. Encerre PostgreSQL e descarte as capturas ao final. Os E2E não registram traces, imagens ou vídeos com links do capturador.

O capturador da Etapa 03 trabalha apenas com `.invalid` e `.test`, e não estabelece conexão SMTP. O corpus completo aprovado permanece fora do Git. Até obter autorização específica de aquisição, use exclusivamente fixtures em testes. [Formato e estimativa](../development-control/AUTH_SECURITY_POLICIES.md#avaliação-de-aquisição-do-corpus--04122026)
