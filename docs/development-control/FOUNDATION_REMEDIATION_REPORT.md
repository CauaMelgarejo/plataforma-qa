# Remediação da Etapa 01 — Fundação Técnica

**Data:** 03/12/2026  
**Escopo:** AUD-FUND-01 / CA-FUND-010  
**Parecer técnico:** APROVADO COM RESSALVAS  
**GATE 04:** decisão humana pendente após correção e reteste.

## Problema e causa raiz

A [auditoria original](FOUNDATION_AUDIT_REPORT.md) reprovou CA-FUND-010 porque o parser HTTP do Express entregava um erro 415 para charset não suportado e o filtro da aplicação devolvia 500. O filtro reconhecia apenas `HttpException` do NestJS. O erro original do adaptador era uma instância de `Error` com `status`, `statusCode` e `expose`. A escolha incorreta de 500 também ativava o log de erro do servidor.

Antes de modificar o filtro, o teste de integração com charset não suportado reproduziu a falha utilizando o adaptador real em loopback. O comando `pnpm --filter @qa/api exec vitest run src/api.integration.test.ts -t 'preserva a rejeição 415'` terminou com código 1, uma falha e cinco casos fora do filtro de execução. A asserção esperava 415, recebeu 500, e o logger emitiu nível `error` para essa requisição.

## Solução

- O filtro preserva um status inteiro de 400 a 599 vindo de `HttpException`. Para erros de cliente do adaptador, exige uma instância de `Error`, `status` inteiro de 400 a 499, `statusCode` idêntico e `expose === true`. Propriedades inválidas ou ilegíveis e falhas internas inesperadas continuam no fallback 500.
- O filtro gera as respostas a partir de um catálogo estático de código e mensagem. Propriedades da exceção servem à decisão de status. Nenhuma mensagem, pilha, cabeçalho ou detalhe interno da exceção é copiado para a resposta.
- O middleware de logs existente usa o status final. O 415 corrigido entra pelo nível `log`, enquanto o 500 inesperado entra pelo nível `error`. Os testes verificam os campos exatos dos dois eventos e os envelopes completos.
- A correção preserva o contrato público do endpoint de saúde. O OpenAPI JSON e os tipos gerados passaram na verificação de sincronismo. Os manifestos e o lockfile permanecem iguais.

### Arquivos

| Arquivo | Alteração |
|---|---|
| `apps/api/src/api-exception.filter.ts` | Reconhecimento estrito de erros do adaptador e catálogo de respostas HTTP. |
| `apps/api/src/api-exception.filter.test.ts` | 18 testes unitários adicionais com exceções reconhecidas, metadados inválidos, fallback e sanitização. |
| `apps/api/src/api.integration.test.ts` | 4 testes novos com Nest/Express reais. Cobrem 400, 413, 415 e 500, além da classificação de log e do envelope. |
| `docs/05-quality/TRACEABILITY.md` | Apêndice de rastreabilidade da remediação. |
| `docs/development-control/APPROVALS.md`, `PROJECT_STATUS.md`, `SESSION_HANDOFF.md` e `TEST_RESULTS.md` | Atualização do estado de autorização, progresso, evidências e continuidade. |
| `docs/development-control/FOUNDATION_REMEDIATION_REPORT.md` | Novo relatório com a matriz atualizada e o parecer da revisão. |

O relatório original da auditoria foi preservado, com SHA-256 `44A6B49B086EABA8EBB6A19E74E9ABF832433C3BFAA3D64524BA9E2F2456489C`.

## Testes e verificações após a correção

Reteste em cópia local temporária com Node.js 24.22.3, pnpm 11.25.0, Vitest 4.1.12, Chromium da versão Playwright fixada e PostgreSQL 17.12 descartável em loopback. O ambiente de testes usou credenciais próprias sem privilégio administrativo no PostgreSQL. O Chromium e as dependências foram reutilizados do cache local.

| Verificação | Comando | Resultado |
|---|---|---|
| Instalação congelada e dependências | `pnpm install --frozen-lockfile --offline`, `pnpm peers check` | Saída 0. Quatro workspaces, 521 pacotes reutilizados e nenhum download. Lockfile preservado e peers compatíveis. |
| Lint, formatação e tipos | `pnpm lint`, `pnpm format:check`, `pnpm typecheck` | Saída 0 em todos. |
| Prisma | `pnpm db:validate`, `pnpm db:generate` | Schema PostgreSQL válido e cliente 7.10.1 gerado. |
| Testes unitários | `pnpm test` | 43 de 43, com 18 casos adicionados. |
| Integração HTTP | `pnpm test:integration` | 9 de 9, com 4 casos adicionados. O 415 agora retorna `UNSUPPORTED_MEDIA_TYPE` em nível `log`. O 500 inesperado retorna envelope sanitizado em nível `error`. |
| Integração PostgreSQL | `pnpm test:postgres` | 2 de 2. Consulta real e falha controlada com credencial inválida. |
| Testes E2E | `pnpm test:e2e` | 2 de 2 com Chromium real. |
| Builds frontend e backend | `pnpm build` | Saída 0 para NestJS e Next.js. |
| OpenAPI | `pnpm contracts:check` | Saída 0, JSON e tipos sincronizados. |
| Inicialização e saúde | `pnpm dev` com consultas HTTP em loopback | API e web HTTP 200, saúde `{"status":"ok"}` e página com API disponível. |
| Auditoria online de advisories | `pnpm audit` | Fora do escopo autorizado nesta remediação. A auditoria anterior registrou zero vulnerabilidades conhecidas no mesmo lockfile. A verificação atual de dependências foi offline. |

Total desta execução: **56 aprovados, 0 reprovados e 0 ignorados**. São os 34 casos anteriores e **22 novos**. Os casos unitários verificam 401, 403, 405, 409, 422 e 429 com exceções isoladas. A suíte HTTP real cobre 400, 404, 413, 415 e 500. A rota de falha 500 existe apenas na fixture de integração, excluída do build. Os processos de aplicação e o cluster descartável foram encerrados.

## Revisão independente e riscos residuais

Um agente de segurança que não implementou a correção revisou a causa raiz, o reconhecimento dos erros, a sanitização, os novos testes e a preservação do escopo e do OpenAPI. A revisão estática foi favorável, sem novos achados P0 a P3 no recorte aprovado. A condição de reteste dinâmico foi atendida pelos resultados acima.

A detecção dos 4xx do Express depende da forma do erro emitido pelo adaptador. O teste HTTP com parser real protege o comportamento contra alterações em futuras atualizações. Os demais achados e sugestões da auditoria original continuam registrados fora desta autorização.

## Matriz atualizada

| Critério | Classificação | Evidência |
|---|---|---|
| CA-FUND-001 | APROVADO | Quatro workspaces, organização coerente e guia local. Instalação limpa concluída. |
| CA-FUND-002 | APROVADO | Next compilado, inicializado no E2E e confirmado no smoke de desenvolvimento. |
| CA-FUND-003 | APROVADO | Nest compilado, inicializado nos testes HTTP e confirmado no smoke. |
| CA-FUND-004 | APROVADO | TypeScript estrito e `pnpm typecheck` com saída 0. |
| CA-FUND-005 | APROVADO | Schema usa PostgreSQL e o Prisma 7 gerou o cliente. |
| CA-FUND-006 | APROVADO | Dois testes com PostgreSQL 17.12 descartável e conta sem privilégios administrativos. |
| CA-FUND-007 | APROVADO | API v1 e contrato OpenAPI reproduzível. JSON/UI testados em modo local explícito. |
| CA-FUND-008 | APROVADO | GET da saúde confirmado com HTTP 200 e corpo esperado. |
| CA-FUND-009 | APROVADO | Next consultou a API real e exibiu indisponibilidade quando a conexão foi recusada. |
| CA-FUND-010 | APROVADO | O teste inicial devolveu 500 em vez de 415. Após a correção, retornou 415 com envelope sanitizado e log de cliente. HTTP 400, 404, 413 e 500 reais também passaram. |
| CA-FUND-011 | APROVADO | Exemplos e guia para variáveis de ambiente, validação Zod e tratamento da origem no Next. Ressalva documental sobre Swagger em AUD-FUND-02. |
| CA-FUND-012 | APROVADO | Busca e revisão na árvore atual sem segredo real identificado. Atestação limitada à árvore observada. |
| CA-FUND-013 | APROVADO | Vitest, Playwright, configuração de integração e execução comprovados. |
| CA-FUND-014 | APROVADO | Testes reais de HTTP, PostgreSQL e navegador e testes unitários de regras técnicas. |
| CA-FUND-015 | APROVADO | Reteste local com 56 casos e verificações registradas neste relatório. A consulta remota ao npm ficou fora desta correção. |
| CA-FUND-016 | APROVADO | Builds Nest e Next com saída 0 em cópia limpa. |
| CA-FUND-017 | APROVADO | Workflow preparado com comandos, banco efêmero e permissões restritas. O critério exige preparação. Execução remota segue pendente. |
| CA-FUND-018 | APROVADO | Hashes dos 41 originais idênticos à baseline e SHA-256 dos 750 bytes originais do README idêntico. |
| CA-FUND-019 | APROVADO | Status, aprovações, pendências, resultados e handoff disponíveis. A classificação atual consta deste relatório. |
| CA-FUND-020 | APROVADO | Árvore, OpenAPI e schema limitados à fundação. Apenas rota técnica de saúde e documentação quando autorizada. |
| CA-FUND-021 | APROVADO | PEN-001 a PEN-005 permanecem abertas em DECISIONS e OPEN_QUESTIONS. Operações observadas limitadas a testes descartáveis. |
| CA-FUND-022 | SEM EVIDÊNCIA SUFICIENTE | A árvore e os registros locais foram revisados. Continuam indisponíveis checkout Git e registros históricos autorizados de publicação. |
| CA-FUND-023 | APROVADO | Revisão independente da correção, contrato intacto, hashes e evidência por critério. |
| CA-FUND-024 | APROVADO | Limites de Git/CI, migrations, segurança e ambiente registrados neste relatório e na governança. |

## Pendências e decisão

**CA-FUND-010 está APROVADO tecnicamente após o reteste.** O **CA-FUND-022 permanece SEM EVIDÊNCIA SUFICIENTE**. O inventário e os registros disponíveis mostram trabalho local e workflow de validação. A comprovação histórica exigiria identificação do checkout oficial, histórico Git e registros autorizados de publicação ou implantação que cubram o período auditado. A ausência dessa comprovação não foi tratada como prova de publicação. O responsável pode decidir formalmente por um aceite com ressalva ou solicitar evidência complementar.

PEN-001 hospedagem, PEN-002 implantação, PEN-003 separação física dos ambientes, PEN-004 armazenamento definitivo e PEN-005 retenção de evidências continuam abertas. O parecer técnico **APROVADO COM RESSALVAS** encaminha a correção para avaliação humana e não altera a decisão formal do GATE 04.

**STATUS: AGUARDANDO DECISÃO HUMANA SOBRE O GATE 04 APÓS CORREÇÃO E RETESTE.**
