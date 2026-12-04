# Etapa 03 — Relatório de testes

**Ambiente:** Windows 11, Node 24.22.3, pnpm 11.25.0, PostgreSQL 17.12, Prisma 7.10.1 e Chromium local do Playwright. Nest e Next operaram em loopback. Bancos com nomes descartáveis, dados `.invalid`, corpus sintético e chaves efêmeras. Nenhuma captura de links permanece como evidência.

## Execuções

| Verificação | Comando | Resultado |
|---|---|---|
| Instalação reproduzível e peers | `pnpm install --frozen-lockfile --offline`, `pnpm peers check` | Passaram no reteste após o sandbox negar a criação de vínculo de store. O lockfile reportou política de dependências em cache. |
| Estático | `pnpm lint`, `pnpm format:check`, `pnpm typecheck` | Passaram no recorte verificado. Ajustes intermediários de tipo e formatação foram retestados. |
| Banco e geração | `pnpm db:validate`, `pnpm db:generate` | Passaram. O schema tem 13 entidades de identidade e segurança. |
| Migration em uma instância descartável | `pnpm --filter @qa/api exec prisma migrate deploy` em banco virgem, seguido de nova execução | Aplicou `20261204000100_identity_security`. Na segunda execução, nenhuma migration pendente. |
| Esquema e sessões | `pnpm --filter @qa/api exec vitest run src/database/identity-schema.integration.test.ts src/auth/session-limits.integration.test.ts` | 6 de 6. Inclui concorrência de equipe, rollback, catálogo, sessão ausente, limites de 60 min e 12 h e revogação com evento. |
| Administração e fuso | `pnpm --filter @qa/api exec vitest run src/administration/administration.postgres.integration.test.ts` | 2 de 2. Bootstrap concorrente, proteção da última administração efetiva, nomes ativos e relógio da sessão não UTC. |
| Unidade API | `pnpm test` | 59 de 59, com 43 anteriores e 16 novos de autorização, senha, corpus, entrega, privacidade e fronteira. |
| HTTP da Fundação | `pnpm test:integration` | 9 de 9. Saúde, envelopes, CORS, logs defensivos e exposição condicionada de Swagger. |
| PostgreSQL e E2E da Fundação | `pnpm test:postgres`, `pnpm test:e2e` | 2 de 2 em cada suíte, com conexão isolada e aplicação real. |
| Design System | `pnpm test:design-system:unit`, `pnpm test:design-system` | 9 de 9 e 21 de 21. Quatro snapshots existentes passaram sem atualização. A reexecução isolada resolveu a concorrência no diretório de artefatos de Playwright. |
| Build | `pnpm build` | Next com Turbopack e Nest com tsc passaram. As 12 páginas de identidade e o BFF aparecem no inventário de rotas. |
| Contratos | `pnpm contracts:generate`, `pnpm contracts:check` e conferência do JSON gerado | 41 operações com IDs distintos, sendo 40 de identidade e uma de saúde. 24 mutações com esquema CSRF. Emissão delegada 202 com DTO de mensagem. |
| Identidade E2E | `pnpm test:identity:e2e` | 5 de 5 na rodada final. Inclui ações administrativas, identidade de ponta a ponta, axe/teclado, privacidade delegada e 20 acessos concorrentes. |
| Consulta atualizada de vulnerabilidades e CI remoto | — | Não executados. Conferência offline do lockfile e peers não equivale a consulta atualizada. |

**Consolidado:** 115 testes aprovados, zero reprovados e zero ignorados na série final por suíte. São 86 regressões preservadas e 29 testes novos, dos quais 16 unitários, oito em PostgreSQL e cinco no Chromium. As rodadas preliminares com falhas são registradas abaixo e não duplicam o total.

## Rodadas de navegador

A primeira rodada do Chromium provou 20 contas simultâneas. Quatro testes novos não completaram devido a seletores exatos do rótulo obrigatório, que já expunha corretamente o nome acessível no navegador. O primeiro reteste confirmou convite, autenticação, recuperação, revogação, 202 uniforme e axe em ambos os temas. A administração identificou mais de um alerta, incluindo o anunciador do Next. Após limitar o teste ao alerta no conteúdo principal, o ensaio avançou e revelou o tratamento indevido de requisição sem corpo no BFF em associação de membro. A checagem do tipo de mídia passou a exigir JSON somente quando há bytes de corpo. O reteste final confirmou HTTP 204 no PUT de associação e os cinco cenários de ponta a ponta. [Causas e correções](AUTH_SECURITY_REMEDIATION_REPORT.md)

## Evidência de segurança e acessibilidade

As provas locais separam o papel runtime com INSERT em auditoria e sem UPDATE, DELETE ou TRUNCATE, e o catálogo de permissões em leitura. Uma consulta no banco descartável confirmou a igualdade do UUID de correlação entre a emissão e seu evento de entrega. O runner usa diretório privado para capturador, sem acesso a SMTP. Testes negativos cobrem origem divergente, corpo não correspondente à assinatura, uso repetido de atestação, falta de assinatura, tentativa de escrita SSR, negação de consulta de usuários pelo delegado e corpus sintético indisponível ou inválido. Não houve consulta de senhas a serviço externo.

O axe foi executado na página de login nos temas Claro e Escuro. O cenário confirma rótulo acessível e tabulação. A suíte dos componentes confirma foco, teclado, reflow, movimento reduzido e regressão visual. A execução não comprova acessibilidade completa das 12 telas ou conformidade integral WCAG 2.2 AA. O CA-DS-05 permanece parcialmente verificado, com 20 cenários assistivos obrigatórios antes da homologação final.

## Capacidade local

Uma rajada de 20 contas sintéticas concorrentes obteve desafio CSRF, login e consulta da identidade por HTTP no BFF. Na rodada final, as 20 completaram com zero respostas inesperadas. Tempo total de 1.221 ms e P95 de 1.210 ms para a cadeia completa, incluindo Argon2id. O ensaio não mede P95 isolado de consultas comuns, capacidade contínua, topologia distribuída ou produção. CPU Intel i5-12400F, 12 contextos. O microteste Argon2id anterior registrou pico de RSS de 305.000 KiB para seu processo Node. Não foi coletada série isolada de CPU/RSS por servidor neste ensaio HTTP.

[Matriz de aceite](AUTH_SECURITY_ACCEPTANCE_MATRIX.md) · [Remediação](AUTH_SECURITY_REMEDIATION_REPORT.md) · [Auditoria independente](AUTH_SECURITY_AUDIT_REPORT.md)
