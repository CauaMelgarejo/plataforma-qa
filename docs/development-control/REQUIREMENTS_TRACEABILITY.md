# Rastreabilidade de aceite

## Etapa 01 — Fundação Técnica

Decisão humana de 03/12/2026. Etapa concluída e aprovada com ressalvas. A evidência técnica abaixo vem do [relatório de remediação](FOUNDATION_REMEDIATION_REPORT.md). A [aprovação formal](APPROVALS.md) registra a decisão humana.

| Critério | Aceite humano | Evidência registrada |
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
| CA-FUND-010 | APROVADO | Regressão 500 → 415, envelope sanitizado, classificação do log e revisão independente favorável. O responsável aprovou o critério após o reteste. |
| CA-FUND-011 | APROVADO | Exemplos e guia para variáveis de ambiente, validação Zod e tratamento da origem no Next. Ressalva documental sobre Swagger em AUD-FUND-02. |
| CA-FUND-012 | APROVADO | Busca e revisão na árvore atual sem segredo real identificado. Atestação limitada à árvore observada. |
| CA-FUND-013 | APROVADO | Vitest, Playwright, configuração de integração e execução comprovados. |
| CA-FUND-014 | APROVADO | Testes reais de HTTP, PostgreSQL e navegador e testes unitários de regras técnicas. |
| CA-FUND-015 | APROVADO | Reteste local com 56 casos documentados no relatório de remediação. A consulta remota ao npm ficou fora desta correção. |
| CA-FUND-016 | APROVADO | Builds Nest e Next com saída 0 em cópia limpa. |
| CA-FUND-017 | APROVADO | Workflow preparado com comandos, banco efêmero e permissões restritas. O critério exige preparação. Execução remota segue pendente. |
| CA-FUND-018 | APROVADO | Hashes dos 41 originais idênticos à baseline e SHA-256 dos 750 bytes originais do README idêntico. |
| CA-FUND-019 | APROVADO | Status, aprovações, pendências, resultados e handoff disponíveis. A classificação atual consta deste relatório. |
| CA-FUND-020 | APROVADO | Árvore, OpenAPI e schema limitados à fundação. Apenas rota técnica de saúde e documentação quando autorizada. |
| CA-FUND-021 | APROVADO | PEN-001 a PEN-005 permanecem abertas em DECISIONS e OPEN_QUESTIONS. Operações observadas limitadas a testes descartáveis. |
| CA-FUND-022 | ACEITO COM RESSALVA | SEM EVIDÊNCIA HISTÓRICA SUFICIENTE. A árvore e os registros locais foram revisados. Checkout Git oficial e registros autorizados de publicação anterior continuam indisponíveis. |
| CA-FUND-023 | APROVADO | Revisão independente da correção, contrato intacto, hashes e evidência por critério. |
| CA-FUND-024 | APROVADO | Limites de Git/CI, migrations, segurança e ambiente registrados neste relatório e na governança. |

## Etapa 02 — Design System

Os critérios abaixo são propostos e aguardam aprovação. O aceite funcional dos módulos segue na [matriz oficial](../05-quality/TRACEABILITY.md).

| Origem | Componente ou entrega | Tarefa | Aceite proposto | Evidência futura |
|---|---|---|---|---|
| UX identidade, tema e tokens | Tokens, tema e densidade | TASK-DS-01 | CA-DS-01 | Contraste renderizado, estados e temas |
| UX controles, formulários e feedback | Primitivos P0 e estados | TASK-DS-02 | CA-DS-02 | Unidade, interação, rótulos e anúncios |
| UX navegação e padrões de dados | Sidebar, abas, diálogo e tabela | TASK-DS-03 | CA-DS-03 | Fluxo sintético navegável, teclado, foco e reflow |
| Solicitação da Etapa 02 | Catálogo e guia | TASK-DS-04 | CA-DS-04 | Demonstrações locais e HTTP 404 produtivo |
| UX acessibilidade e qualidade | WCAG nas superfícies da etapa | TASK-DS-05 | CA-DS-05 | Verificação manual e automatizada, nos dois temas |
| Fundação e estratégia de qualidade | Regressões e gates de build | TASK-DS-05 | CA-DS-06 | Relatório de comandos e preservação dos 56 testes |
| Escopo, UX e módulos futuros | P1 aprovados e contratos especializados | TASK-DS-06 | CA-DS-07 | Aceites individuais e especificação documental |

[Plano](DESIGN_SYSTEM_PLAN.md) · [Inventário com rastreios de consumo futuro](DESIGN_SYSTEM_COMPONENT_INVENTORY.md)
