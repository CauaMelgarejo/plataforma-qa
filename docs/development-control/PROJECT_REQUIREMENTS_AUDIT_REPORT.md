# Etapa 04 — Revisão independente de RBAC

Revisão estática por agente independente em 04/12/2026, com leitura de autorização NestJS, ACL, serviços PRJ/REQ, migration, provas, interfaces e BFF. A execução de suites consta no [relatório de testes](PROJECT_REQUIREMENTS_TEST_REPORT.md). Nenhum P0 ou P1 foi identificado nos caminhos revisados.

| Achado | Impacto | Correção ou seguimento | Evidência |
| --- | --- | --- | --- |
| P2. Paginação de seleção e ordenação | O seletor de módulos e os controles de ordenação restringiam escolhas à página visível. CA-REQ-02, CA-PRJ-12, CA-REQ-04. | Seletor paginado e escolha de âncora entre páginas. Mantida a lacuna de reteste específico de teclado entre páginas. | `project-requirements.tsx` e `project-tree.tsx` |
| P2. Escopo na trilha de transições | Faltava indicar o alcance aplicado em ações sensíveis, embora ator, ação e recurso fossem registrados. CA-PRJ-15. | Uso da classificação central de escopo em arquivamento, reativação e transferência de projeto e nas transições de requisito. | `projectAuditScope`, `project-domain.service.ts`, `requirements.service.ts` |
| P3. Documentos históricos como aparente regra vigente | Expectativas de CA-ACL-01 e CA-PRJ-05/07/08 podiam confundir validação. | Seções vigentes e matriz individual apontam para histórico preservado. | [Matriz](PROJECT_REQUIREMENTS_ACCEPTANCE_MATRIX.md) |
| Lacuna. Acessibilidade e carga | Evidências iniciais não abrangem todos os fluxos de teclado, falhas e foco, nem série de alta cardinalidade ou consulta seletiva. | Acompanhar CA-PRJ-16/17 como parciais. | [Aceite](PROJECT_REQUIREMENTS_ACCEPTANCE_MATRIX.md) |

## Segurança verificada

A política central aplica alcance global de ADM, vínculo ativo dos demais, negação por padrão, guarda de estado, 404 para recurso fora do alcance e 403 para ação negada sobre recurso visível. Mutações revalidam a autorização sob as travas de administração e projeto. A recuperação exige ADM efetivo, revisão, justificativa e validações transacionais. A integridade física e o filtro obrigatório por projeto protegem árvore, itens, histórico e matriz. O BFF conserva allowlist, origem para escrita, prova assinada do transporte, cookies limitados e cache desativado. A trilha distingue ações para as quais foi usado alcance global.

O parecer independente é favorável ao modelo revisado, com as ressalvas registradas. A decisão humana e a homologação operacional permanecem pendentes.
